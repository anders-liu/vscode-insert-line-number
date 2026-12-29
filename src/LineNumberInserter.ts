import * as vscode from 'vscode';
import { InsertLineNumberConfig } from './configuration';

interface FormatQuickPickItem extends vscode.QuickPickItem {
    apply(): Thenable<boolean>;
}

export function onActivate(/* context: vscode.ExtensionContext */) {
    setupDefaultFormatConfigs();
}

export function execInsertLineNumber(/* context: vscode.ExtensionContext */) {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
        vscode.window.showWarningMessage("No activated editor.");
        return;
    }

    const version = editor.document.version;
    const quickPickItems = buildFormatQuickPickItems(editor, formatConfigs);
    vscode.window.showQuickPick(quickPickItems, {
        canPickMany: false,
        placeHolder: "Select a format (Define your own formats under 'InsertLineNumber.formats' in config file.)"
    }).then(item => {
        if (item && vscode.window.activeTextEditor === editor && editor.document.version === version) {
            item.apply();
        }
    });
}

function getSelectedLines(selections: readonly vscode.Selection[]): number[] {
    const lines = new Set<number>();
    for (const { start, end } of selections) {
        for (let line = start.line; line <= end.line; line++) {
            lines.add(line);
        }
    }
    return Array.from(lines).sort((a, b) => a - b);
}

export function buildFormatQuickPickItems(
    editor: vscode.TextEditor,
    formats: InsertLineNumberConfig.Format[]): FormatQuickPickItem[] {

    const lines = getSelectedLines(editor.selections);
    return formats.map(format => {
        const config = { ...defaultFormat, ...format };
        const start = config.start;
        const numberAt = (index: number) => start === "current" ? lines[index] + 1 : start + index;
        const last = lines.length - 1;
        const width = config.width === "alignToLast" ? numberAt(last).toString().length : config.width;
        const prefixAt = (index: number) => formatNumber(numberAt(index), config, width);

        return {
            label: `[${prefixAt(0)}] - [${prefixAt(last)}]`,
            description: JSON.stringify(config),
            apply: () => editor.edit(builder => {
                lines.forEach((line, index) => {
                    builder.insert(new vscode.Position(line, 0), prefixAt(index));
                });
            })
        };
    });
}

function formatNumber(
    n: number,
    formatConfig: Required<InsertLineNumberConfig.Format>,
    width: number | "normal"): string {

    let str = n.toString();

    if (typeof width === "number") {
        str = padString(
            str,
            width,
            formatConfig.padding === "zero" ? "0" : " ",
            formatConfig.align === "right");
    }

    return formatConfig.prefix + str + formatConfig.suffix;
}

function padString(str: string, width: number, paddingChar: string, padLeft: boolean): string {
    if (str.length >= width) {
        return str;
    }

    const padStr = paddingChar.repeat(width - str.length);
    return padLeft ? padStr + str : str + padStr;
}

function setupDefaultFormatConfigs() {
    formatConfigs = vscode.workspace
        .getConfiguration("InsertLineNumber")
        .get("formats") as InsertLineNumberConfig.Format[];
}

const defaultFormat: Required<InsertLineNumberConfig.Format> = {
    start: 1,
    align: "left",
    padding: "space",
    width: "normal",
    prefix: "",
    suffix: ":  "
};

let formatConfigs: InsertLineNumberConfig.Format[];
