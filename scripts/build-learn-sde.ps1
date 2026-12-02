# Rebuild with PowerShell 7: ./scripts/build-learn-sde.ps1 /path/to/learn-SDE
param([Parameter(Mandatory)][string]$SourceRepo)
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
$rev = 'ca29755c119d85cce7a266cea2ff85bcc29f4b3e'
$mediaRev = '13c91992a7224ab3b720077cfb6d0dfebe6fde05'
$dest = Join-Path (Split-Path $PSScriptRoot -Parent) 'learn-sde'
function Blob($file) { (git -C $SourceRepo show "${rev}:$file") -join "`n" }
function Write-Page($file,$html) {
    $path = Join-Path $dest $file
    [void][IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($path))
    [IO.File]::WriteAllText($path, $html + "`n")
}
$figures = @(git -C $SourceRepo ls-tree --name-only -r $rev course/figures)
foreach ($figure in $figures) {
    if ($figure -notmatch '^course/(figures/[a-z0-9-]+\.svg)$') { throw "Unexpected course asset: $figure" }
    Write-Page $Matches[1] (Blob $figure)
}
$files = @(git -C $SourceRepo ls-tree --name-only -r $rev course | Where-Object { $_ -match '/\d\d-.*\.md$' })
if ($files.Count -ne 7) { throw 'Expected seven lessons' }
$pages = @{'README.md'='index.html'; 'assignment.md'='assignment.html'; 'reader.html'='index.html'}
$lessons = for ($i=0;$i -lt $files.Count;$i++) {
    $md=Blob $files[$i]
    if($md -notmatch '^# (第.+?讲) · ([^\n]+)') { throw $files[$i] }
    $item=[pscustomobject]@{n=$i+1;ordinal=$Matches[1];title=$Matches[2];md=$md;url="lesson-$($i+1).html"}
    $pages[[IO.Path]::GetFileName($files[$i])]=$item.url
    $item
}
function ReaderLink($url) {
    if($pages.ContainsKey($url)) {return $pages[$url]}
    if($url -eq '../library/README.md') {return 'library/reader.html#index'}
    if($url -match '^\.\./library/([\w-]+)/(ch\d+)\.md$') {return "library/reader.html#$($Matches[1])-$($Matches[2])"}
    if($url -eq '../learning/lesson-01.md') {return 'handbook.html#lesson1'}
    if($url -match '^https?://') {return $url}
    throw "Missing reading destination: $url"
}
function Render($md){
    $html=(ConvertFrom-Markdown -InputObject $md).Html
    $html=[regex]::Replace($html,'href="([^"]+)"',{param($m) 'href="'+(ReaderLink $m.Groups[1].Value)+'"'})
    $html.Replace('<table>','<div class="table-scroll" role="region" aria-label="对照表" tabindex="0"><table>').Replace('</table>','</table></div>')
}
function Menu($number){
    $items=foreach($l in $lessons){
        $attr=if($number -eq $l.n){' aria-current="page"'}else{''}
        "<li><a href=""$($l.url)""$attr>$($l.title)</a></li>"
    }
    '<a href="index.html">七讲目录</a><ol>'+($items -join '')+'</ol><a href="handbook.html#lesson1">课堂案例</a> · <a href="assignment.html">自选作业</a>'
}
function Layout($title,$content,$class){
@"
<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>$title · learn-SDE · zyxooo Lab</title><link rel="stylesheet" href="course.css"></head>
<body><a class="skip" href="#text">跳至正文</a><header class="mast"><a class="brand" href="../">zyxooo Lab</a><nav aria-label="位置"><a href="../#learning">Learn</a><a href="index.html">learn-SDE</a></nav></header>
<main class="$class">$content</main></body></html>
"@
}
$intro=Render ((Blob 'course/README.md').Replace('。下载完整仓库后也可以打开[网页版主课](reader.html)。','。'))
$intro=[regex]::Replace($intro,'(?s)<h2[^>]*>(课程来源与 Stanford CS146S)</h2>(.*)$','<details class="sources"><summary>$1</summary>$2</details>')
Write-Page 'index.html' (Layout '和 coding agent 一起开发软件' "<article id=""text"">$intro</article>" 'index')
foreach($l in $lessons){
    $html=Render $l.md
    if(!$html.Contains('<p><strong>延伸阅读</strong>')){throw "Missing reading anchor in $($l.url)"}
    $html=$html.Replace('<p><strong>延伸阅读</strong>','<p id="reading" tabindex="-1"><strong>延伸阅读</strong>')
    $html=[regex]::Replace($html,'<p>(<a href="index.html">七讲目录</a>[^\r\n]*)</p>\s*$',{param($m) '<footer><nav aria-label="接着读">'+$m.Groups[1].Value.Replace('</a> · <a ','</a> <a ')+'</nav></footer>'})
    $menu=Menu $l.n
    $nav="<nav class=""rail"" aria-label=""课程目录"">$menu</nav><details class=""picker""><summary>$($l.ordinal) · 目录</summary><nav aria-label=""切换讲次"">$menu</nav></details>"
    Write-Page $l.url (Layout "$($l.ordinal) · $($l.title)" "$nav<article id=""text"">$html</article>" 'spread')
}
Write-Page 'assignment.html' (Layout '自选作业' ('<article id="text">'+(Render (Blob 'course/assignment.md'))+'</article>') 'index')

# Keep the original chapter/case anchors. Shared videos remain at their immutable public revision.
function Supplement($file,$prefix){
    $html=Blob $file
    $html=[regex]::Replace($html,'href="(?:\.\./)?course/reader\.html(?:#([^"]+))?"',{param($m)
        $anchor=$m.Groups[1].Value
        $target = if ($anchor -match '^lesson-(\d+)(-reading)?$') {
            'lesson-'+$Matches[1]+'.html'+$(if($Matches[2]){'#reading'})
        } elseif(!$anchor -or $anchor -eq 'contents'){'index.html'} else {throw "Unknown anchor $anchor"}
        'href="'+$prefix+$target+'"'
    })
    $html=[regex]::Replace($html,'href="((?:library/)?[\w-]+/media/ch\d+\.(?:mp4|srt))"',{param($m)
        $path=$m.Groups[1].Value
        if(!$path.StartsWith('library/')){$path='library/'+$path}
        'href="https://raw.githubusercontent.com/shihao-zhang/learn-SDE/'+$mediaRev+'/'+$path+'"'
    })
    $html=$html.Replace('href="learning/worksheet.md"','href="https://github.com/shihao-zhang/learn-SDE/blob/'+$mediaRev+'/learning/worksheet.md"')
    $html=$html.Replace('href="learning/course-map.svg"','href="../assets/learn-sde-course-map.svg"')
    Write-Page $file $html
}
Supplement 'handbook.html' ''
Supplement 'library/reader.html' '../'
