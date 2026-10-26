import type { Extension } from "../extension";
import { decode } from "./decode";
import { execute } from "./execute";
import { Zicsr } from "./instructions";

export default class ZicsrExtension implements Extension {
  name = "Zicsr";
  instruction = Zicsr;
  decode = decode;
  execute = execute;
}
