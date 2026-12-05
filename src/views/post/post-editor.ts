/**
 * post-editor.ts — 書く画面の Tiptap の組み (post.md P-04・P-20)。書ける物は P-20 の 9 つだけ:
 * 段落・改行・見出し 2/3・太字・リンク (http/https)・箇条書き / 番号 (入れ子なし)・引用 (段落だけ)・画像 (この記事の画像だけ)・区切り線。
 * 表に無い物 (斜体・取り消し線・コード・表・見出し 1/4・外の画像) は組みに入れないので、貼り付けても字だけ残る (ProseMirror の型に合わない物は落ちる)
 */
import type { Extensions } from "@tiptap/core";
import Document from "@tiptap/extension-document";
import Paragraph from "@tiptap/extension-paragraph";
import Text from "@tiptap/extension-text";
import Heading from "@tiptap/extension-heading";
import Bold from "@tiptap/extension-bold";
import Link from "@tiptap/extension-link";
import { BulletList, ListItem, OrderedList } from "@tiptap/extension-list";
import Blockquote from "@tiptap/extension-blockquote";
import Image from "@tiptap/extension-image";
import HorizontalRule from "@tiptap/extension-horizontal-rule";
import HardBreak from "@tiptap/extension-hard-break";
import { Dropcursor, Gapcursor, Placeholder, TrailingNode, UndoRedo } from "@tiptap/extensions";

/** 画像の場所から記事の画像の番号を拾う (/blog/u/<id>/i/<n> か、書く画面の印 #n=<n>)。外の画像は null */
export function imageNo(src: string | null): number | null {
  const m = src ? /(?:#n=|\/i\/)(\d+)$/.exec(src) : null;
  return m ? Number(m[1]) : null;
}
export const isHttp = (u: string): boolean => /^https?:\/\/[^\s]+$/i.test(u.trim());

/** 記事の画像 (1 行に 1 つ・alt は任意)。番号 n を持ち、番号の無い画像 (外の画像の貼り付け) は読まない */
const PostImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      n: { default: null, parseHTML: (el: HTMLElement) => imageNo(el.getAttribute("src")), renderHTML: () => ({}) },
    };
  },
  parseHTML() {
    return [{ tag: "img[src]", getAttrs: (el: HTMLElement) => (imageNo(el.getAttribute("src")) ? null : false) }];
  },
}).configure({ inline: false, allowBase64: false, HTMLAttributes: { loading: "lazy" } });

export function postExtensions(placeholder: () => string): Extensions {
  return [
    Document, Text, HardBreak,
    Paragraph,
    Heading.configure({ levels: [2, 3] }),
    Bold,
    Link.configure({
      openOnClick: false, autolink: true, linkOnPaste: true, defaultProtocol: "https",
      isAllowedUri: (url) => isHttp(url),
      HTMLAttributes: { rel: "ugc nofollow noopener", target: "_blank" },
    }),
    BulletList, OrderedList,
    ListItem.extend({ content: "paragraph" }), // 入れ子なし・項目は 1 段落 (P-20)
    Blockquote.extend({ content: "paragraph+" }), // 引用の中は段落だけ
    PostImage,
    HorizontalRule,
    Dropcursor.configure({ color: "#c8922a", width: 2 }), Gapcursor, TrailingNode, UndoRedo,
    Placeholder.configure({ placeholder }),
  ];
}
