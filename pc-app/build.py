"""Build the Windows PC app (Electron) + NSIS installer.
Run: python pc-app/build.py
Uses the cached Electron zip in %LOCALAPPDATA%\\electron\\Cache (no big downloads).
"""
import os, sys, glob, shutil, subprocess, zipfile, time

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
LOCAL = os.environ.get('LOCALAPPDATA', '')
BUILD = os.path.join(HERE, 'build')
DIST = os.path.join(ROOT, 'dist')
VERSION = '2.0'
APP_NAME = 'MessMate'
PORTABLE_DIR = os.path.join(BUILD, 'MessMate-win32-x64')


def run(cmd, cwd=None, env=None, quiet=False):
    if not quiet:
        print('>', ' '.join(cmd))
    r = subprocess.run(cmd, cwd=cwd, env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding='utf-8', errors='replace')
    if r.returncode != 0:
        print(r.stdout[-3000:])
        raise SystemExit('command failed: ' + str(cmd[0]))
    if not quiet and r.stdout.strip():
        print(r.stdout.strip()[-1200:])
    return r.stdout


def find_electron_zip():
    cands = sorted(glob.glob(os.path.join(LOCAL, 'electron', 'Cache', '*', 'electron-v*-win32-x64.zip')),
                   key=os.path.getmtime, reverse=True)
    if not cands:
        raise SystemExit('No cached Electron zip found')
    return cands[0]


def main():
    os.makedirs(DIST, exist_ok=True)
    shutil.rmtree(BUILD, ignore_errors=True)
    os.makedirs(BUILD)

    # 1. icons
    ico = os.path.join(ROOT, 'tools', 'generated', 'messmate.ico')
    if not os.path.isfile(ico):
        run([sys.executable, os.path.join(ROOT, 'tools', 'make-icons.py')])

    # 2. unpack Electron
    ez = find_electron_zip()
    print('Electron:', ez)
    with zipfile.ZipFile(ez) as z:
        z.extractall(PORTABLE_DIR)
    exe = os.path.join(PORTABLE_DIR, 'electron.exe')
    if not os.path.isfile(exe):
        raise SystemExit('electron.exe missing after extract')
    app_exe = os.path.join(PORTABLE_DIR, 'MessMate.exe')
    os.replace(exe, app_exe)

    # 3. app files
    res = os.path.join(PORTABLE_DIR, 'resources')
    default_asar = os.path.join(res, 'default_app.asar')
    if os.path.exists(default_asar):
        os.remove(default_asar)
    app_dir = os.path.join(res, 'app')
    web_dir = os.path.join(app_dir, 'web')
    os.makedirs(os.path.join(web_dir, 'assets', 'js'))
    shutil.copy2(os.path.join(HERE, 'package.json'), os.path.join(app_dir, 'package.json'))
    shutil.copy2(os.path.join(HERE, 'main.js'), os.path.join(app_dir, 'main.js'))
    for rel in ['index.html', 'manifest.webmanifest', 'sw.js',
                'assets/styles.css', 'assets/icon.svg', 'assets/icon-192.png',
                'assets/icon-512.png', 'assets/icon-maskable-512.png']:
        shutil.copy2(os.path.join(ROOT, rel), os.path.join(web_dir, rel))
    for js in glob.glob(os.path.join(ROOT, 'assets', 'js', '*.js')):
        shutil.copy2(js, os.path.join(web_dir, 'assets', 'js', os.path.basename(js)))

    # 4. patch exe icon + version info with rcedit (installed under pc-app/tools/node_modules)
    rcedit_dir = os.path.join(HERE, 'tools')
    if not os.path.isdir(os.path.join(rcedit_dir, 'node_modules', 'rcedit')):
        os.makedirs(rcedit_dir, exist_ok=True)
        run(['npm.cmd', 'install', '--prefix', rcedit_dir, '--no-save', '--no-audit', '--no-fund', '--no-package-lock', 'rcedit@5'], cwd=HERE)
    patch_js = os.path.join(HERE, 'rcedit-patch.js')
    run(['node', patch_js, app_exe, ico], cwd=HERE)

    # 5. portable zip
    pzip = os.path.join(DIST, 'MessMate-PC-%s.zip' % VERSION)
    if os.path.exists(pzip):
        os.remove(pzip)
    print('zipping portable app...')
    with zipfile.ZipFile(pzip, 'w', zipfile.ZIP_DEFLATED, compresslevel=6) as z:
        for dirpath, dirs, files in os.walk(PORTABLE_DIR):
            for f in files:
                full = os.path.join(dirpath, f)
                rel = os.path.relpath(full, PORTABLE_DIR).replace('\\', '/')
                z.write(full, APP_NAME + '/' + rel)
    print('portable zip:', pzip, os.path.getsize(pzip))

    # 6. NSIS installer
    ns = sorted(glob.glob(os.path.join(LOCAL, 'electron-builder', 'Cache', 'nsis-*', 'nsis-*', 'makensis.exe')), key=os.path.getmtime, reverse=True)
    if not ns:
        print('makensis.exe not found — skipping installer')
        return
    makensis = ns[0]
    nsi = os.path.join(HERE, 'installer.nsi')
    out_exe = os.path.join(DIST, 'MessMate-Setup-%s.exe' % VERSION)
    if os.path.exists(out_exe):
        os.remove(out_exe)
    run([makensis, '/V2', '/DAPP_VERSION=' + VERSION, '/DOUT_EXE=' + out_exe, nsi], cwd=HERE)
    print('installer:', out_exe, os.path.getsize(out_exe))


if __name__ == '__main__':
    main()
