const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const inputFile = '道德经-原文与翻译.txt';
const outputEpub = '道德经-原文与翻译.epub';
const finalTempDir = path.join(process.cwd(), 'epub_gen_target');

// 1. 解析文本文件
function parseChapters(content) {
  const chapters = [];
  const sections = content.split(/第.+?章/);
  const titles = content.match(/第.+?章/g);

  if (!titles) return [];

  for (let i = 0; i < titles.length; i++) {
    const title = titles[i];
    let body = sections[i + 1] || '';

    // 清理格式，转义为HTML，按行分割并包裹在<p>中
    const paragraphs = body.trim().split('\n').map(p => {
      const clean = p.trim()
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
      return clean ? `<p>${clean}</p>` : '';
    }).filter(p => p !== '').join('\n    ');

    chapters.push({
      title: title,
      content: paragraphs
    });
  }
  return chapters;
}

// 2. 创建目录结构
if (fs.existsSync(finalTempDir)) {
  fs.rmSync(finalTempDir, { recursive: true, force: true });
}
fs.mkdirSync(finalTempDir, { recursive: true });
fs.mkdirSync(path.join(finalTempDir, 'META-INF'), { recursive: true });
fs.mkdirSync(path.join(finalTempDir, 'OEBPS'), { recursive: true });
fs.mkdirSync(path.join(finalTempDir, 'OEBPS', 'text'), { recursive: true });

// 3. 生成文件内容
// mimetype 必须没有换行
fs.writeFileSync(path.join(finalTempDir, 'mimetype'), 'application/epub+zip', { encoding: 'ascii' });

// container.xml
fs.writeFileSync(path.join(finalTempDir, 'META-INF', 'container.xml'), `<?xml version="1.0"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`);

const content = fs.readFileSync(inputFile, 'utf-8');
const chapters = parseChapters(content);

// XHTML chapters
chapters.forEach((ch, i) => {
  const fileName = `chapter_${i + 1}.xhtml`;
  const xhtml = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.1//EN" "http://www.w3.org/TR/xhtml11/DTD/xhtml11.dtd">
<html xmlns="http://www.w3.org/1999/xhtml">
<head>
  <title>${ch.title}</title>
  <style>
    body { font-family: "Source Han Serif CN", serif; line-height: 1.8; padding: 5%; }
    h1 { text-align: center; color: #2c3e50; border-bottom: 2px solid #ecf0f1; padding-bottom: 0.5em; }
    p { text-indent: 2em; margin: 0.5em 0; }
  </style>
</head>
<body>
  <h1>${ch.title}</h1>
  <div class="content">
    ${ch.content}
  </div>
</body>
</html>`;
  fs.writeFileSync(path.join(finalTempDir, 'OEBPS', 'text', fileName), xhtml);
});

// content.opf
const manifest = chapters.map((_, i) => `<item id="chapter_${i + 1}" href="text/chapter_${i + 1}.xhtml" media-type="application/xhtml+xml"/>`).join('\n    ');
const spine = chapters.map((_, i) => `<itemref idref="chapter_${i + 1}"/>`).join('\n    ');

fs.writeFileSync(path.join(finalTempDir, 'OEBPS', 'content.opf'), `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" unique-identifier="BookId" version="2.0">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:opf="http://www.idpf.org/2007/opf">
    <dc:title>道德经-原文与翻译对照版</dc:title>
    <dc:creator>老子</dc:creator>
    <dc:language>zh-CN</dc:language>
    <dc:identifier id="BookId">urn:uuid:daodejing-${Date.now()}</dc:identifier>
  </metadata>
  <manifest>
    <item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>
    ${manifest}
  </manifest>
  <spine toc="ncx">
    ${spine}
  </spine>
</package>`);

// toc.ncx
const navPoints = chapters.map((ch, i) => `
    <navPoint id="navPoint-${i + 1}" playOrder="${i + 1}">
      <navLabel><text>${ch.title}</text></navLabel>
      <content src="text/chapter_${i + 1}.xhtml"/>
    </navPoint>`).join('');

fs.writeFileSync(path.join(finalTempDir, 'OEBPS', 'toc.ncx'), `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE ncx PUBLIC "-//NISO//DTD ncx 2005-1//EN" "http://www.daisy.org/z3986/2005/ncx-2005-1.dtd">
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx" version="2005-1">
  <head>
    <meta name="dtb:uid" content="urn:uuid:daodejing-v1"/>
    <meta name="dtb:depth" content="1"/>
    <meta name="dtb:totalPageCount" content="0"/>
    <meta name="dtb:maxPageNumber" content="0"/>
  </head>
  <docTitle><text>道德经-原文与翻译对照版</text></docTitle>
  <navMap>
    ${navPoints}
  </navMap>
</ncx>`);

console.log('Generating EPUB using Python helper for strict compliance...');
try {
  if (fs.existsSync(outputEpub)) fs.unlinkSync(outputEpub);
  execSync(`python zip_epub.py "${finalTempDir}" "${outputEpub}"`);
  console.log(`Successfully created ${outputEpub}`);
  fs.rmSync(finalTempDir, { recursive: true, force: true });
} catch (err) {
  console.error('Error creating EPUB:', err.message);
}
