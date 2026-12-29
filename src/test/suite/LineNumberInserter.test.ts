import * as assert from 'assert';
import * as vscode from 'vscode';
import { buildFormatQuickPickItems } from '../../LineNumberInserter';

suite("Insert Line Number", function () {
    let editor: vscode.TextEditor;
    const content = "a\nb\nc\nd\ne\nf\ng\nh\ni\nj";

    setup(async function () {
        const document = await vscode.workspace.openTextDocument({ content });
        editor = await vscode.window.showTextDocument(document);
    });

    teardown(async function () {
        if (vscode.window.activeTextEditor === editor) {
            await vscode.commands.executeCommand("workbench.action.revertAndCloseActiveEditor");
        }
    });

    function cursor(line: number) {
        return new vscode.Selection(line, 0, line, 0);
    }

    test("numbers sparse cursors in document order and previews the same width", async function () {
        editor.selections = [cursor(5), cursor(1), cursor(3)];
        const [item] = buildFormatQuickPickItems(editor, [{ start: 9, width: "alignToLast", align: "right" }]);
        assert.strictEqual(item.label, "[ 9:  ] - [11:  ]");
        await item.apply();
        assert.strictEqual(editor.document.getText(), "a\n 9:  b\nc\n10:  d\ne\n11:  f\ng\nh\ni\nj");
    });

    test("uses actual line numbers across gaps with current", async function () {
        editor.selections = [cursor(1), cursor(9)];
        const [item] = buildFormatQuickPickItems(editor, [
            { start: "current", width: "alignToLast", align: "right", padding: "zero" }
        ]);
        assert.strictEqual(item.label, "[02:  ] - [10:  ]");
        await item.apply();
        assert.strictEqual(editor.document.getText(), "a\n02:  b\nc\nd\ne\nf\ng\nh\ni\n10:  j");
    });

    test("numbers a line shared by two selections only once", async function () {
        editor.selections = [new vscode.Selection(2, 0, 1, 0), new vscode.Selection(2, 1, 3, 1)];
        const [item] = buildFormatQuickPickItems(editor, [{}]);
        await item.apply();
        assert.strictEqual(editor.document.getText(), "a\n1:  b\n2:  c\n3:  d\ne\nf\ng\nh\ni\nj");
    });

    test("keeps a single cursor on its own line", async function () {
        editor.selections = [cursor(3)];
        const [item] = buildFormatQuickPickItems(editor, [{ start: "current" }]);
        assert.strictEqual(item.label, "[4:  ] - [4:  ]");
        await item.apply();
        assert.strictEqual(editor.document.getText(), "a\nb\nc\n4:  d\ne\nf\ng\nh\ni\nj");
    });
});
