//! The editor's server (desk/), which Python runs. They talk by lines of JSON: desk/host.py is its side.
use std::fs::File;
use std::io::{self, BufRead, BufReader, Write};
use std::os::windows::process::CommandExt;
use std::process::{Child, ChildStdin, Command, Stdio};
use std::thread;

use serde_json::{json, Value};

use crate::program::Folders;

const NO_WINDOW: u32 = 0x0800_0000;

pub enum Said {
    /// Where the page is.
    Address(String),
    /// It wants a folder: the title for the window that asks for it.
    ChooseFolder(String),
    Ended,
}

pub struct Desk {
    child: Child,
    hears: ChildStdin,
}

impl Desk {
    /// told: what to do with each thing that it says. It is called from another thread.
    pub fn start(folders: &Folders, told: impl Fn(Said) + Send + 'static) -> io::Result<Desk> {
        let editor = folders.program.join("editor");
        let mut child = Command::new(folders.program.join("python/pythonw.exe"))
            .arg(editor.join("editor.py"))
            .args(["--hosted", "--settings"])
            .arg(&folders.settings)
            .current_dir(&editor)
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .stderr(File::create(folders.own.join("errors.txt"))?)
            .creation_flags(NO_WINDOW)
            .spawn()?;
        let (hears, says) = child.stdin.take().zip(child.stdout.take()).expect("both are piped");
        thread::spawn(move || {
            for line in BufReader::new(says).lines().map_while(Result::ok) {
                if let Some(said) = understood(&line) {
                    told(said);
                }
            }
            told(Said::Ended);
        });
        Ok(Desk { child, hears })
    }

    pub fn answer(&mut self, folder: Option<String>) {
        // If it is not there any more, Ended is on its way.
        let _ = writeln!(self.hears, "{}", json!(folder)).and_then(|()| self.hears.flush());
    }
}

impl Drop for Desk {
    fn drop(&mut self) {
        let _ = self.child.kill();
    }
}

fn understood(line: &str) -> Option<Said> {
    let said: Value = serde_json::from_str(line).ok()?;
    let text = |key: &str| said[key].as_str().map(str::to_owned);
    text("address").map(Said::Address).or_else(|| text("choose_folder").map(Said::ChooseFolder))
}
