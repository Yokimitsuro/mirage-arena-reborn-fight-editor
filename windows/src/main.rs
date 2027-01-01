//! The fight editor as one program for Windows: the page in a window of its own, with all that it
//! needs inside. The editor itself is in desk/ and web/, and is the same as from its source.
#![windows_subsystem = "windows"]

mod desk;
mod place;
mod program;
mod window;
mod words;

use std::error::Error;

fn main() {
    if let Err(wrong) = open() {
        window::tell(&wrong.to_string());
    }
}

fn open() -> Result<(), Box<dyn Error>> {
    window::run(program::ready()?)
}
