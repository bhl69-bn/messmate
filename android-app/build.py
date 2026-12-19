"""Build MessMate-2.0.apk (offline WebView app) without Gradle.
Run from anywhere: python android-app/build.py
Needs: Android SDK (build-tools + platform), JDK 17+.
"""
import os, sys, glob, shutil, subprocess, zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SDK = os.path.join(os.environ.get('LOCALAPPDATA', ''), 'Android', 'Sdk')
BUILD = os.path.join(HERE, 'build')
DIST = os.path.join(ROOT, 'dist')
VERSION = '2.0'
KS_DIR = os.path.join(HERE, 'keystore')
KS = os.path.join(KS_DIR, 'messmate-release.jks')
KS_PASS = 'messmate2026'
KS_ALIAS = 'messmate'


def run(cmd, env=None, cwd=None, quiet=False):
    if not quiet:
        print('>', ' '.join(os.path.basename(str(c)) if i == 0 else str(c) for i, c in enumerate(cmd)))
    r = subprocess.run(cmd, env=env, cwd=cwd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding='utf-8', errors='replace')
    if r.returncode != 0:
        print(r.stdout)
        raise SystemExit('command failed: ' + str(cmd[0]))
    if not quiet and r.stdout.strip():
        print(r.stdout.strip()[-1000:])
    return r.stdout


def find_tool(name):
    bt = sorted(glob.glob(os.path.join(SDK, 'build-tools', '*')), key=lambda p: [int(x) if x.isdigit() else 0 for x in os.path.basename(p).replace('-', '.').split('.')])
    for d in reversed(bt):
        for ext in ('.exe', '.bat', ''):
            p = os.path.join(d, name + ext)
            if os.path.isfile(p):
                return p
    raise SystemExit('missing build-tools tool: ' + name)


def find_android_jar():
    plats = sorted(glob.glob(os.path.join(SDK, 'platforms', 'android-*')))
    for d in reversed(plats):
        p = os.path.join(d, 'android.jar')
        if os.path.isfile(p):
            return p
    raise SystemExit('missing platforms/android-*/android.jar')


def find_jdk():
    cands = []
    cands += glob.glob(os.path.join(os.path.expanduser('~'), '.gradle', 'jdks', '*'))
    cands += [r'C:\Program Files\Android\Android Studio\jbr']
    best = None
    for c in cands:
        javac = os.path.join(c, 'bin', 'javac.exe')
        if not os.path.isfile(javac):
            continue
        out = subprocess.run([javac, '-version'], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True).stdout
        major = 0
        for tok in out.replace('_', '.').split():
            if tok and tok[0].isdigit():
                try:
                    major = int(tok.split('.')[0])
                except Exception:
                    pass
                break
        if major >= 17 and (best is None or major > best[0]):
            best = (major, c)
    if not best:
        raise SystemExit('No JDK 17+ found')
    print('JDK', best[0], best[1])
    return best[1]


def main():
    if not os.path.isdir(SDK):
        raise SystemExit('Android SDK not found at ' + SDK)
    aapt2 = find_tool('aapt2')
    zipalign = find_tool('zipalign')
    d8 = find_tool('d8')
    apksigner = find_tool('apksigner')
    android_jar = find_android_jar()
    jdk = find_jdk()
    env = os.environ.copy()
    env['JAVA_HOME'] = jdk
    env['PATH'] = os.path.join(jdk, 'bin') + os.pathsep + env.get('PATH', '')

    shutil.rmtree(BUILD, ignore_errors=True)
    os.makedirs(BUILD)
    os.makedirs(DIST, exist_ok=True)
    assets = os.path.join(BUILD, 'assets')
    os.makedirs(os.path.join(assets, 'assets', 'js'))

    # web assets
    for rel, dst in [
        ('index.html', 'index.html'),
        ('manifest.webmanifest', 'manifest.webmanifest'),
        ('assets/styles.css', 'assets/styles.css'),
        ('assets/icon.svg', 'assets/icon.svg'),
        ('assets/icon-192.png', 'assets/icon-192.png'),
        ('assets/icon-512.png', 'assets/icon-512.png'),
        ('assets/icon-maskable-512.png', 'assets/icon-maskable-512.png'),
    ]:
        shutil.copy2(os.path.join(ROOT, rel), os.path.join(assets, dst))
    for js in glob.glob(os.path.join(ROOT, 'assets', 'js', '*.js')):
        shutil.copy2(js, os.path.join(assets, 'assets', 'js', os.path.basename(js)))

    # 1. resources
    res_zip = os.path.join(BUILD, 'res.zip')
    run([aapt2, 'compile', '--dir', os.path.join(HERE, 'res'), '-o', res_zip], env=env)

    base_apk = os.path.join(BUILD, 'base.apk')
    run([aapt2, 'link', '-o', base_apk, '-I', android_jar,
         '--manifest', os.path.join(HERE, 'AndroidManifest.xml'),
         '--java', os.path.join(BUILD, 'gen'),
         '-R', res_zip, '--auto-add-overlay',
         '-A', assets,
         '--min-sdk-version', '29', '--target-sdk-version', '34',
         '--version-code', '1', '--version-name', VERSION], env=env)

    # 2. java
    classes = os.path.join(BUILD, 'classes')
    os.makedirs(classes)
    run([os.path.join(jdk, 'bin', 'javac.exe'), '-encoding', 'UTF-8', '-source', '8', '-target', '8',
         '-Xlint:-options', '-bootclasspath', android_jar, '-d', classes,
         os.path.join(HERE, 'src', 'com', 'messmate', 'app', 'MainActivity.java')], env=env)

    # 3. dex
    dex_dir = os.path.join(BUILD, 'dex')
    os.makedirs(dex_dir)
    class_files = glob.glob(os.path.join(classes, 'com', 'messmate', 'app', '*.class'))
    run([d8, '--release', '--lib', android_jar, '--min-api', '29', '--output', dex_dir] + class_files, env=env)
    dex = os.path.join(dex_dir, 'classes.dex')
    if not os.path.isfile(dex):
        raise SystemExit('d8 did not produce classes.dex')

    # 4. add classes.dex to apk
    with zipfile.ZipFile(base_apk, 'a', zipfile.ZIP_DEFLATED) as z:
        z.write(dex, 'classes.dex')

    # 5. align
    aligned = os.path.join(BUILD, 'aligned.apk')
    run([zipalign, '-f', '-p', '4', base_apk, aligned], env=env)

    # 6. keystore (self-signed release key; keep it to sign future updates)
    os.makedirs(KS_DIR, exist_ok=True)
    if not os.path.isfile(KS):
        print('creating keystore', KS)
        run([os.path.join(jdk, 'bin', 'keytool.exe'), '-genkeypair', '-keystore', KS,
             '-alias', KS_ALIAS, '-keyalg', 'RSA', '-keysize', '2048', '-validity', '10000',
             '-storepass', KS_PASS, '-keypass', KS_PASS,
             '-dname', 'CN=MessMate, OU=Personal, O=MessMate, L=Dhaka, C=BD'], env=env)
        with open(os.path.join(KS_DIR, 'README.txt'), 'w', encoding='utf-8') as f:
            f.write('MessMate APK signing key\nAlias: %s\nStore/key password: %s\n'
                    'Keep this folder safe: future APK updates must be signed with the same key\n'
                    'to install over the existing app without uninstalling (and losing local data).\n' % (KS_ALIAS, KS_PASS))

    out_apk = os.path.join(DIST, 'MessMate-%s.apk' % VERSION)
    if os.path.exists(out_apk):
        os.remove(out_apk)
    run([apksigner, 'sign', '--ks', KS, '--ks-key-alias', KS_ALIAS,
         '--ks-pass', 'pass:' + KS_PASS, '--key-pass', 'pass:' + KS_PASS,
         '--out', out_apk, aligned], env=env)
    run([apksigner, 'verify', '--verbose', '--print-certs', out_apk], env=env)
    print('\nBuilt:', out_apk, os.path.getsize(out_apk), 'bytes')


if __name__ == '__main__':
    main()
