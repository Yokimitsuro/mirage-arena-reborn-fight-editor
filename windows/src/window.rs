//! The window: the page in it, what the editor asks for, and how it is closed.
use std::error::Error;
use std::process::Command;
use std::thread;
use std::time::{Duration, Instant};

use rfd::{FileDialog, MessageButtons, MessageDialog, MessageDialogResult, MessageLevel};
use tao::event::{Event, WindowEvent};
use tao::event_loop::{ControlFlow, EventLoop, EventLoopBuilder, EventLoopProxy};
use tao::platform::run_return::EventLoopExtRunReturn;
use tao::platform::windows::IconExtWindows;
use tao::window::{Icon, Theme, Window, WindowBuilder};
use wry::{WebContext, WebView, WebViewBuilder};

use crate::desk::{Desk, Said};
use crate::place::Place;
use crate::program::Folders;
use crate::words::{language_here, words, Words};

const TITLE: &str = "Mirage Arena Fight Editor";
const BACK: (u8, u8, u8, u8) = (12, 17, 28, 255); // That of the page, in web/styles/base.css.
const ICON: u16 = 1;

/// Asks the page to go, as a browser would: whether something is not saved, and the language. What is
/// being written counts as written, and the page starts to save it then (web/main.js), so a moment
/// later it may be another answer.
const LEAVING: &str = "document.activeElement?.blur();
    [!dispatchEvent(new Event('beforeunload', { cancelable: true })), document.documentElement.lang]";
const ONE_MOMENT: Duration = Duration::from_millis(150);
const PATIENCE: Duration = Duration::from_secs(3);

enum Told {
    Desk(Said),
    /// What the page says to LEAVING.
    Unsaved(bool, String),
    AskAgain,
    /// The page has had time enough to answer.
    Late(Instant),
}

pub fn run(folders: Folders) -> Result<(), Box<dyn Error>> {
    let mut events: EventLoop<Told> = EventLoopBuilder::with_user_event().build();
    let proxy = events.create_proxy();
    let mut place = Place::kept_in(&folders.own);
    let window = Place::begin(WindowBuilder::new())
        .with_title(TITLE)
        .with_window_icon(Icon::from_resource(ICON, None).ok())
        .with_theme(Some(Theme::Dark))
        .with_background_color(BACK)
        .with_visible(false)
        .build(&events)?;
    place.give_back(&window);
    let to_events = events.create_proxy();
    let desk = Desk::start(&folders, move |said| drop(to_events.send_event(Told::Desk(said))))?;
    let mut editor = Editor { page: None, window, place, proxy, desk, folders, language: language_here(), closing: None };
    events.run_return(|event, _, flow| {
        *flow = ControlFlow::Wait;
        if editor.heard(event) == After::Close {
            *flow = ControlFlow::Exit;
        }
    });
    editor.place.keep(&editor.window);
    Ok(())
}

pub fn tell(text: &str) {
    MessageDialog::new().set_level(MessageLevel::Warning).set_title(TITLE).set_description(text).show();
}

#[derive(PartialEq)]
enum After {
    GoOn,
    Close,
}

struct Editor {
    page: Option<WebView>, // It goes away before its window.
    window: Window,
    place: Place,
    proxy: EventLoopProxy<Told>,
    desk: Desk,
    folders: Folders,
    language: String,
    /// Since when it is being closed.
    closing: Option<Instant>,
}

impl Editor {
    fn heard(&mut self, event: Event<Told>) -> After {
        match event {
            Event::WindowEvent { event: WindowEvent::CloseRequested, .. } => self.close(),
            Event::WindowEvent { event: WindowEvent::Resized(_) | WindowEvent::Moved(_), .. } => {
                self.place.note(&self.window);
                After::GoOn
            }
            Event::UserEvent(Told::Desk(said)) => self.desk_said(said),
            Event::UserEvent(Told::Unsaved(unsaved, language)) => self.leave(unsaved, language),
            Event::UserEvent(Told::AskAgain) => self.ask_to_leave(),
            Event::UserEvent(Told::Late(since)) if self.closing == Some(since) => After::Close,
            _ => After::GoOn,
        }
    }

    fn words(&self) -> &'static Words {
        words(&self.language)
    }

    // ---- what the editor says

    fn desk_said(&mut self, said: Said) -> After {
        match said {
            Said::Address(address) => self.show(&address),
            Said::ChooseFolder(title) => {
                let folder = FileDialog::new().set_parent(&self.window).set_title(title).pick_folder();
                self.desk.answer(folder.map(|path| path.to_string_lossy().into_owned()));
                After::GoOn
            }
            Said::Ended => {
                tell(&format!("{}\n{}", self.words().ended, self.folders.own.join("errors.txt").display()));
                After::Close
            }
        }
    }

    fn show(&mut self, address: &str) -> After {
        let own = address.split('#').next().unwrap_or_default().to_owned();
        let mut context = WebContext::new(Some(self.folders.own.join("page")));
        let page = WebViewBuilder::new_with_web_context(&mut context)
            .with_background_color(BACK)
            .with_hotkeys_zoom(true)
            .with_navigation_handler(move |to| to.starts_with(&own))
            .with_url(address)
            .build(&self.window);
        match page {
            Ok(page) => {
                self.window.set_visible(true);
                let _ = page.focus();
                self.page = Some(page);
                After::GoOn
            }
            Err(_) => {
                let opened = Command::new("rundll32").args(["url.dll,FileProtocolHandler", address]).spawn();
                tell(opened.map_or_else(|wrong| wrong.to_string(), |_| self.words().in_browser.to_owned()).as_str());
                After::Close
            }
        }
    }

    // ---- closing it

    fn close(&mut self) -> After {
        if self.closing.is_some() {
            return After::GoOn;
        }
        let since = Instant::now();
        self.closing = Some(since);
        self.later(PATIENCE, Told::Late(since));
        self.ask_to_leave()
    }

    fn ask_to_leave(&mut self) -> After {
        let Some(page) = &self.page else { return After::Close };
        let proxy = self.proxy.clone();
        let asked = page.evaluate_script_with_callback(LEAVING, move |said| {
            let (unsaved, language) = serde_json::from_str(&said).unwrap_or_else(|_| (false, language_here()));
            let _ = proxy.send_event(Told::Unsaved(unsaved, language));
        });
        if asked.is_ok() {
            After::GoOn
        } else {
            After::Close
        }
    }

    fn leave(&mut self, unsaved: bool, language: String) -> After {
        self.language = language;
        let Some(since) = self.closing else { return After::GoOn };
        if !unsaved {
            return After::Close;
        }
        if since.elapsed() + 2 * ONE_MOMENT < PATIENCE {
            self.later(ONE_MOMENT, Told::AskAgain);
            return After::GoOn;
        }
        self.closing = None;
        let answer = MessageDialog::new()
            .set_parent(&self.window)
            .set_level(MessageLevel::Warning)
            .set_title(TITLE)
            .set_description(self.words().unsaved)
            .set_buttons(MessageButtons::YesNo)
            .show();
        if answer == MessageDialogResult::Yes {
            After::Close
        } else {
            After::GoOn
        }
    }

    fn later(&self, wait: Duration, told: Told) {
        let proxy = self.proxy.clone();
        thread::spawn(move || {
            thread::sleep(wait);
            let _ = proxy.send_event(told);
        });
    }
}
