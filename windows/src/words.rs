//! What is said outside of the page, which has its own words.

pub struct Words {
    pub unsaved: &'static str,
    pub in_browser: &'static str,
    pub ended: &'static str,
}

const ENGLISH: Words = Words {
    unsaved: "Something could not be saved yet. Close the editor anyway?",
    in_browser:
        "This computer has no WebView2, so the editor is open in your browser.\n\nPress OK when you have done, to close it.",
    ended: "The editor has stopped. What went wrong is in this file:",
};
const SPANISH: Words = Words {
    unsaved: "Hay algo que todavía no se ha podido guardar. ¿Cerrar el editor de todas formas?",
    in_browser: "Este ordenador no tiene WebView2, así que el editor se ha abierto en tu navegador.\n\n\
                 Pulsa Aceptar cuando acabes, para cerrarlo.",
    ended: "El editor se ha parado. Lo que ha fallado está en este archivo:",
};

/// language: "es", "es-ES", "en"...
pub fn words(language: &str) -> &'static Words {
    if language.starts_with("es") {
        &SPANISH
    } else {
        &ENGLISH
    }
}

/// That of the computer, for when the page has not said which one it is in.
pub fn language_here() -> String {
    const LONGEST: usize = 85;
    #[link(name = "kernel32")]
    extern "system" {
        fn GetUserDefaultLocaleName(name: *mut u16, size: i32) -> i32;
    }
    let mut name = [0u16; LONGEST];
    // SAFETY: it writes no more than the size that it is given.
    let size = unsafe { GetUserDefaultLocaleName(name.as_mut_ptr(), LONGEST as i32) };
    String::from_utf16_lossy(&name[..usize::try_from(size - 1).unwrap_or(0)])
}
