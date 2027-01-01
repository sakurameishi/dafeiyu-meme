# 将大肥鱼装入 DeepSeek Harness Desktop

下列命令适用于 Windows PowerShell 和 DeepSeek Harness Desktop 0.3.0-rc.4。只想手动选图时，双击 `dafeiyu-meme.html` 即可。插件安装使用 [Desktop 自带的命令行工具](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.3.0-rc.4/apps/desktop/README.md#bundled-command-runtime)，不需要编辑 Codex 的规则。

## 1. 确认安装包和客户端

下载并解压完整项目，把文件夹放在准备长期保留的位置。下列命令从包含 `README.md` 的项目根目录执行。仅下载了插件时，将下方的 `$pkg` 改成安装包的完整路径。插件管理器会在配置中记录该路径，请保留原文件。

先启动过一次 Desktop，确保它已初始化。等任务完成，再通过「应用 → 退出」或托盘菜单完全退出。若有任务警告，请先取消退出，等任务结束。只关闭窗口可能仍会保留后台进程。

在下方第一行填入实际安装目录里的 `dsh.cmd` 路径。不要使用其他版本的全局 `dsh`。

```powershell
$dsh = Read-Host '请输入 Desktop 安装目录下 resources\runtime\cli\bin\dsh.cmd 的完整路径（不加引号）'
$pkg = (Resolve-Path -LiteralPath '.\installation\dafeiyu-meme-1.0.0.tgz' -ErrorAction Stop).Path
if (Get-Process -Name 'DeepSeek Harness' -ErrorAction SilentlyContinue) { throw '请先完全退出客户端' }
if ((Get-FileHash -LiteralPath $pkg -Algorithm SHA256).Hash -ne 'B4F2C028855167F78DA56B63970AE09CDF59E7EAB0CFCDA376646458607D98EA') { throw '安装包校验失败' }
& $dsh --version
```

## 2. 备份并安装

保持同一 PowerShell 窗口。以下命令把已有的配置和锁文件备份到当前目录下的 `backups/`，逐个校验后，从本地安装。备份属于个人文件，请妥善保存。

```powershell
$ErrorActionPreference = 'Stop'
if (Get-Process -Name 'DeepSeek Harness' -ErrorAction SilentlyContinue) { throw '请先完全退出客户端' }
$dshHome = if ($env:DSH_HOME) { $env:DSH_HOME } else { Join-Path $HOME '.dsh' }
$desktopDir = Join-Path $dshHome 'profiles\desktop'
if (!(Test-Path -LiteralPath (Join-Path $desktopDir 'package.json'))) { throw '请先初始化 Desktop' }
$backup = New-Item -ItemType Directory -Path (Join-Path 'backups' ('desktop-' + (Get-Date -Format 'yyyyMMdd-HHmmss-fff')))
foreach ($name in 'package.json','cordis.yml','cordis.patch.yml','pnpm-lock.yaml','pnpm-workspace.yaml') {
    $src = Join-Path $desktopDir $name
    if (Test-Path -LiteralPath $src -PathType Leaf) {
        $dst = Join-Path $backup.FullName $name
        Copy-Item -LiteralPath $src -Destination $dst
        if ((Get-FileHash -LiteralPath $src).Hash -ne (Get-FileHash -LiteralPath $dst).Hash) { throw "备份失败 $name" }
    }
}
Write-Output $backup.FullName
& $dsh plugin --profile desktop add $pkg --offline --ignore-scripts
if ($LASTEXITCODE -ne 0) { throw '安装失败，请检查本地包路径和现有依赖的离线缓存' }
& $dsh plugin --profile desktop list --depth 0
```

列表应含 `dafeiyu-meme@1.0.0`，已有插件也应保留。如果配置中已有这个版本，可以直接检查安装，无需重复添加。

## 3. 检查并试用

完整项目附带只读检查脚本，使用 Node.js 24 即可运行。第一条检查压缩包解压后的文件，第二条还会核对本地安装和启用配置。两者都不调用模型。

```powershell
node installation/check.mjs --files-only
node installation/check.mjs
```

重开客户端，新建对话，试试「请发一张大肥鱼喝咖啡的贴纸」。模型调用 `send_dafeiyu` 后，贴纸会出现在当轮回复末尾。若没有显示，请核对插件页的启用状态及当前模型是否可调用工具。检查脚本通过仅代表文件和配置相符，实际选图由模型决定。

## 4. 卸载

完全退出 Desktop，再在设置过 `$dsh` 的 PowerShell 窗口里运行下方命令。新窗口请先按第一步设置 `$dsh`。

```powershell
& $dsh plugin --profile desktop remove dafeiyu-meme
```

用 `& $dsh plugin --profile desktop list --depth 0` 确认已移除，然后重开 Desktop。此命令只指定大肥鱼，保留下载的图片、离线选图页和备份。
