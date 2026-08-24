"use client";

import {
  BlockquotePlugin,
  BoldPlugin,
  CodePlugin,
  H1Plugin,
  H2Plugin,
  H3Plugin,
  ItalicPlugin,
  StrikethroughPlugin,
  UnderlinePlugin,
} from "@platejs/basic-nodes/react";
import { CodeBlockPlugin } from "@platejs/code-block/react";
import { LinkPlugin } from "@platejs/link/react";
import {
  BulletedListPlugin,
  ListItemPlugin,
  ListPlugin,
  NumberedListPlugin,
} from "@platejs/list-classic/react";
import { EquationPlugin, InlineEquationPlugin } from "@platejs/math/react";
import { ImagePlugin } from "@platejs/media/react";
import { TablePlugin } from "@platejs/table/react";
import { createPlatePlugin } from "platejs/react";
import { ImageElement } from "./image-element";
import { InlineQuestionElement } from "./inline-question-element";
import { VideoElement } from "./video-element";
import { FileElement } from "./file-element";

const VideoPlugin = createPlatePlugin({
  key: "video",
  node: { isElement: true, isVoid: true },
}).withComponent(VideoElement);

const FilePlugin = createPlatePlugin({
  key: "file",
  node: { isElement: true, isVoid: true },
}).withComponent(FileElement);

const InlineQuestionPlugin = createPlatePlugin({
  key: "inline_question",
  node: {
    isElement: true,
    isVoid: true,
    isInline: true,
  },
}).withComponent(InlineQuestionElement);

export const richEditorPlugins = [
  BoldPlugin,
  ItalicPlugin,
  UnderlinePlugin,
  StrikethroughPlugin,
  CodePlugin,
  H1Plugin,
  H2Plugin,
  H3Plugin,
  BlockquotePlugin,
  ListPlugin,
  BulletedListPlugin,
  NumberedListPlugin,
  ListItemPlugin,
  LinkPlugin,
  CodeBlockPlugin,
  TablePlugin,
  ImagePlugin.withComponent(ImageElement),
  VideoPlugin,
  FilePlugin,
  EquationPlugin,
  InlineEquationPlugin,
  InlineQuestionPlugin,
];
