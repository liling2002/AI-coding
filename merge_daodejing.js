const fs = require('fs');
const path = require('path');

// 配置
const CONFIG = {
    originalFile: '道德经原文.txt',
    translationFile: '道德经翻译.txt',
    outputFile: '道德经-原文与翻译.txt',
    encoding: 'utf8'
};

/**
 * 解析原文文件，提取每一章
 */
function parseOriginal(content) {
    const chapters = [];
    const lines = content.split('\n');
    let currentChapter = null;
    let chapterContent = [];

    for (let line of lines) {
        line = line.trim();

        // 检测章节标题（例如：第一章、第二章等）
        const chapterMatch = line.match(/第(.+?)章/);

        if (chapterMatch) {
            // 保存上一章
            if (currentChapter !== null && chapterContent.length > 0) {
                chapters.push({
                    number: currentChapter,
                    numberArabic: chineseToNumber(currentChapter),
                    content: chapterContent.join('\n').trim()
                });
            }

            // 开始新章
            currentChapter = chapterMatch[1];
            chapterContent = [];
        } else if (currentChapter !== null && line && !line.startsWith('●') && !line.startsWith('---')) {
            // 添加到当前章节内容
            chapterContent.push(line);
        }
    }

    // 保存最后一章
    if (currentChapter !== null && chapterContent.length > 0) {
        chapters.push({
            number: currentChapter,
            numberArabic: chineseToNumber(currentChapter),
            content: chapterContent.join('\n').trim()
        });
    }

    return chapters;
}

/**
 * 中文数字转阿拉伯数字
 */
function chineseToNumber(chinese) {
    const chineseNums = {
        '零': 0, '一': 1, '二': 2, '三': 3, '四': 4,
        '五': 5, '六': 6, '七': 7, '八': 8, '九': 9,
        '十': 10, '百': 100
    };

    // 如果已经是数字，直接返回
    if (/^\d+$/.test(chinese)) {
        return chinese;
    }

    // 单个中文数字（一到九）
    if (chinese.length === 1 && chineseNums[chinese] !== undefined) {
        return String(chineseNums[chinese]);
    }

    // 处理特殊情况
    if (chinese === '十') return '10';
    if (chinese.startsWith('十') && chinese.length === 2) {
        // 十一、十二...十九
        return String(10 + chineseNums[chinese[1]]);
    }
    if (chinese.endsWith('十')) {
        // 二十、三十...九十
        return String(chineseNums[chinese[0]] * 10);
    }
    if (chinese.length === 3 && chinese[1] === '十') {
        // 二十一、三十五等
        return String(chineseNums[chinese[0]] * 10 + chineseNums[chinese[2]]);
    }
    if (chinese.startsWith('八十')) {
        return '8' + (chinese.length > 2 ? chineseNums[chinese[2]] : '0');
    }

    return chinese; // 无法转换，返回原值
}

/**
 * 解析翻译文件，提取每一章
 */
function parseTranslation(content) {
    const chapters = [];
    const lines = content.split('\n');
    let currentChapter = null;
    let currentChapterArabic = null;
    let chapterContent = [];

    for (let line of lines) {
        line = line.trim();

        // 检测章节标题（例如：**第一章** 或 **第11章**）
        const chapterMatch = line.match(/\*\*第(.+?)章\*\*/);

        if (chapterMatch) {
            // 保存上一章
            if (currentChapter !== null && chapterContent.length > 0) {
                chapters.push({
                    number: currentChapter,
                    numberArabic: currentChapterArabic,
                    content: chapterContent.join('\n').trim()
                });
            }

            // 开始新章
            currentChapter = chapterMatch[1];
            // 如果已经是阿拉伯数字，直接使用；否则转换
            currentChapterArabic = /^\d+$/.test(currentChapter) ? currentChapter : chineseToNumber(currentChapter);

            // 修正翻译文件中的错误编号 (第67-81章的编号在源文件中出现了偏移)
            let num = parseInt(currentChapterArabic);
            if (num === 67) currentChapterArabic = "80";
            else if (num === 68) currentChapterArabic = "81";
            else if (num >= 69 && num <= 81) currentChapterArabic = String(num - 2);

            chapterContent = [];
        } else if (currentChapter !== null && line) {
            // 添加到当前章节内容
            chapterContent.push(line);
        }
    }

    // 保存最后一章
    if (currentChapter !== null && chapterContent.length > 0) {
        chapters.push({
            number: currentChapter,
            numberArabic: currentChapterArabic,
            content: chapterContent.join('\n').trim()
        });
    }

    return chapters;
}

/**
 * 合并原文和翻译
 */
function mergeChapters(originalChapters, translationChapters) {
    let output = '《道德经》全文（八十一章）- 原文与翻译对照版\n\n';
    output += '='.repeat(60) + '\n\n';

    for (let i = 0; i < originalChapters.length; i++) {
        const original = originalChapters[i];
        const translation = translationChapters.find(t =>
            t.numberArabic === original.numberArabic || t.number === original.number
        );

        // 章节标题
        output += `第${original.number}章\n`;
        output += '-'.repeat(60) + '\n\n';

        // 原文
        output += '【原文】\n';
        output += original.content + '\n\n';

        // 翻译
        if (translation) {
            output += '【翻译】\n';
            output += translation.content + '\n';
        } else {
            output += '【翻译】\n';
            output += '（翻译缺失）\n';
        }

        output += '\n' + '='.repeat(60) + '\n\n';
    }

    output += '《道德经》全文完\n';
    return output;
}

/**
 * 主函数
 */
function main() {
    try {
        console.log('开始处理道德经文件...\n');

        // 读取文件
        console.log('1. 读取原文文件...');
        const originalContent = fs.readFileSync(CONFIG.originalFile, CONFIG.encoding);
        console.log(`   ✓ 原文文件读取成功 (${originalContent.length} 字符)`);

        console.log('2. 读取翻译文件...');
        const translationContent = fs.readFileSync(CONFIG.translationFile, CONFIG.encoding);
        console.log(`   ✓ 翻译文件读取成功 (${translationContent.length} 字符)\n`);

        // 解析章节
        console.log('3. 解析原文章节...');
        const originalChapters = parseOriginal(originalContent);
        console.log(`   ✓ 解析完成，共 ${originalChapters.length} 章`);

        console.log('4. 解析翻译章节...');
        const translationChapters = parseTranslation(translationContent);
        console.log(`   ✓ 解析完成，共 ${translationChapters.length} 章`);
        console.log('\n   【调试】前15章编号:');
        translationChapters.slice(0, 15).forEach(ch => {
            console.log(`   - 第${ch.number}章 => ${ch.numberArabic}`);
        });
        console.log('');

        // 合并
        console.log('5. 合并原文与翻译...');
        const mergedContent = mergeChapters(originalChapters, translationChapters);
        console.log(`   ✓ 合并完成\n`);

        // 保存
        console.log('6. 保存到文件...');
        fs.writeFileSync(CONFIG.outputFile, mergedContent, CONFIG.encoding);
        console.log(`   ✓ 文件已保存: ${CONFIG.outputFile}\n`);

        console.log('✅ 所有步骤完成！');
        console.log(`\n输出文件: ${path.resolve(CONFIG.outputFile)}`);
        console.log(`文件大小: ${mergedContent.length} 字符`);

    } catch (error) {
        console.error('❌ 处理过程中发生错误:');
        console.error(error.message);
        process.exit(1);
    }
}

// 运行
main();
