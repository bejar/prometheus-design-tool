# Installing the Prometheus Design Tool

The tool is a desktop application for **Windows x64** and **Linux x64**. macOS is not
supported.

## Where to get it

Installers are published as GitHub Release assets by the `Build` workflow:

- Windows: `prometheus-design-tool-<version>-win-x64.exe`
- Linux AppImage: `prometheus-design-tool-<version>-linux-x86_64.AppImage`
- Linux Debian package: `prometheus-design-tool-<version>-linux-amd64.deb`
- Linux RPM package: `prometheus-design-tool-<version>-linux-x86_64.rpm`

Builds are not code-signed. Your operating system will show a warning the first time.

## Windows

1. Download the `.exe` installer.
2. If SmartScreen appears, choose **More info** and then **Run anyway**.
3. Follow the installer. You can choose the installation directory.
4. Launch **Prometheus Design Tool** from the Start menu or desktop shortcut.

## Linux

### AppImage (any distribution)

```bash
chmod +x prometheus-design-tool-0.2.0-linux-x86_64.AppImage
./prometheus-design-tool-0.2.0-linux-x86_64.AppImage
```

If the AppImage reports a missing FUSE library, install `libfuse2` (Ubuntu/Debian) or
`fuse-libs` (Fedora), or run it with:

```bash
./prometheus-design-tool-0.2.0-linux-x86_64.AppImage --appimage-extract-and-run
```

### Debian package (Ubuntu, Debian, Mint)

```bash
sudo apt install ./prometheus-design-tool-0.2.0-linux-amd64.deb
```

Then launch it from the application menu or run `prometheus-design-tool`.

### RPM package (Fedora, RHEL, openSUSE)

```bash
sudo dnf install ./prometheus-design-tool-0.2.0-linux-x86_64.rpm
```

On openSUSE, use `sudo zypper install ./prometheus-design-tool-0.2.0-linux-x86_64.rpm`.

## First launch

1. Start the application.
2. Choose **Open example** to explore a complete smart-library design, or **New project**.
3. Use **Save** to store your work as a `.pdproj` file.

Projects are plain JSON files stored wherever you choose. The tool does not use a server,
cloud storage or telemetry.

## Updating and uninstalling

- Windows: install the newer `.exe` over the previous version, or uninstall from
  **Settings → Apps**.
- Linux AppImage: replace the file.
- Linux DEB: `sudo apt remove prometheus-design-tool`.
- Linux RPM: `sudo dnf remove prometheus-design-tool`.

## Troubleshooting

- **The app does not start on Linux**: run it from a terminal to see the error; missing
  FUSE or sandbox permissions are the usual causes.
- **The PDF export is empty**: make sure a project is open and try a different report type.
- **A project will not open**: the Problems panel shows schema errors with the offending
  path. Keep a backup of the `.pdproj` file.

The `author`, `homepage` and maintainer email in the packaging metadata are placeholders.
Replace them before distributing the tool publicly.
