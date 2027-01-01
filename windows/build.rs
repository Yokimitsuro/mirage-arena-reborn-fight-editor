//! What Windows shows of the program: its icon, its name, and that it knows of large screens.

fn main() {
    println!("cargo:rerun-if-changed=icon.ico");
    println!("cargo:rerun-if-changed=program.manifest");
    println!("cargo:rerun-if-env-changed=PACKAGE");
    let mut resource = winres::WindowsResource::new();
    resource
        .set_icon("icon.ico")
        .set_manifest_file("program.manifest")
        .set("ProductName", "Mirage Arena Fight Editor")
        .set("LegalCopyright", "Copyright (c) 2026 Yokimitsuro")
        .set("FileDescription", "Mirage Arena Fight Editor");
    resource.compile().expect("its resources");
}
