//! Where the window was, for the next time.
use std::fs;
use std::path::{Path, PathBuf};

use serde_json::{json, Value};
use tao::dpi::{LogicalSize, PhysicalPosition, PhysicalSize};
use tao::window::{Window, WindowBuilder};

const USUAL: LogicalSize<f64> = LogicalSize::new(1440.0, 900.0);
const LEAST: LogicalSize<f64> = LogicalSize::new(900.0, 600.0);
/// How much of it has to be on a screen for somebody to take it from there.
const SEEN: i32 = 100;

pub struct Place {
    file: PathBuf,
    /// The last one while it was neither as large as the screen nor hidden.
    last: Option<(PhysicalPosition<i32>, PhysicalSize<u32>)>,
}

impl Place {
    pub fn kept_in(folder: &Path) -> Place {
        Place { file: folder.join("window.json"), last: None }
    }

    pub fn begin(builder: WindowBuilder) -> WindowBuilder {
        builder.with_inner_size(USUAL).with_min_inner_size(LEAST)
    }

    /// Puts the window where it was, if that is still on some screen.
    pub fn give_back(&mut self, window: &Window) {
        let kept: Value =
            fs::read_to_string(&self.file).ok().and_then(|text| serde_json::from_str(&text).ok()).unwrap_or_default();
        let number = |key: &str| kept[key].as_i64().and_then(|value| i32::try_from(value).ok());
        if let (Some(x), Some(y), Some(width), Some(height)) = (number("x"), number("y"), number("width"), number("height")) {
            let on_a_screen = window.available_monitors().any(|screen| {
                let (at, size) = (screen.position(), screen.size());
                x + width > at.x + SEEN
                    && x < at.x + size.width as i32 - SEEN
                    && y >= at.y - SEEN
                    && y < at.y + size.height as i32 - SEEN
            });
            if on_a_screen {
                window.set_outer_position(PhysicalPosition::new(x, y));
                window.set_inner_size(PhysicalSize::new(width, height));
            }
        }
        window.set_maximized(kept["whole"].as_bool().unwrap_or(false));
        self.note(window);
    }

    pub fn note(&mut self, window: &Window) {
        if !window.is_maximized() && !window.is_minimized() {
            self.last = window.outer_position().ok().map(|at| (at, window.inner_size()));
        }
    }

    pub fn keep(&self, window: &Window) {
        if let Some((at, size)) = self.last {
            let kept = json!({"x": at.x, "y": at.y, "width": size.width, "height": size.height, "whole": window.is_maximized()});
            let _ = fs::write(&self.file, kept.to_string()); // It is only where the window was.
        }
    }
}
