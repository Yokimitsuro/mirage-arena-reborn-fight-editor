//! What the program brings inside, Python and the editor, and where it is unpacked: once for each
//! version, in a folder of its own.
use std::collections::hash_map::DefaultHasher;
use std::hash::{Hash, Hasher};
use std::io::{self, Cursor};
use std::path::{Path, PathBuf};
use std::time::Duration;
use std::{env, fs, process};

/// tools/build_exe.py makes it and says where it is.
static PACKAGE: &[u8] = include_bytes!(env!("PACKAGE"));
const NAME: &str = "Mirage Arena Fight Editor";
const UNPACKED: &str = "program-";
const HALF: &str = "half-";
const LEFT_BEHIND: Duration = Duration::from_secs(600); // Nobody takes so long to unpack it.

pub struct Folders {
    /// Python and the editor.
    pub program: PathBuf,
    /// What it keeps: how the window was, and what is not beside the program.
    pub own: PathBuf,
    /// Beside the program if they are there, for who carries it about.
    pub settings: PathBuf,
}

pub fn ready() -> io::Result<Folders> {
    let local = env::var_os("LOCALAPPDATA").map_or_else(env::temp_dir, PathBuf::from);
    let own = local.join(NAME);
    fs::create_dir_all(&own)?;
    let beside = env::current_exe()?.with_file_name("settings.json");
    let settings = if beside.is_file() { beside } else { own.join("settings.json") };
    Ok(Folders { program: unpacked(&own)?, own, settings })
}

fn unpacked(own: &Path) -> io::Result<PathBuf> {
    let mut hasher = DefaultHasher::new();
    PACKAGE.hash(&mut hasher);
    let folder = own.join(format!("{UNPACKED}{:016x}", hasher.finish()));
    if folder.is_dir() {
        return Ok(folder);
    }
    remove_others(own);
    // As a whole or not at all, even if somebody opens it twice.
    let half = own.join(format!("{HALF}{}", process::id()));
    zip::ZipArchive::new(Cursor::new(PACKAGE)).and_then(|mut package| package.extract(&half))?;
    if let Err(wrong) = fs::rename(&half, &folder) {
        let _ = fs::remove_dir_all(&half);
        if !folder.is_dir() {
            return Err(wrong);
        }
    }
    Ok(folder)
}

/// Those of other versions. One that is open stays, as Windows does not let it go.
fn remove_others(own: &Path) {
    for entry in fs::read_dir(own).into_iter().flatten().flatten() {
        let (path, name) = (entry.path(), entry.file_name());
        let age = entry.metadata().and_then(|about| about.modified()).ok().and_then(|made| made.elapsed().ok());
        let is_closed = || fs::remove_file(path.join("python/pythonw.exe")).is_ok();
        let goes = match name.to_string_lossy() {
            name if name.starts_with(UNPACKED) => is_closed(),
            name if name.starts_with(HALF) => age.is_some_and(|age| age > LEFT_BEHIND),
            _ => false,
        };
        if goes {
            let _ = fs::remove_dir_all(path);
        }
    }
}
