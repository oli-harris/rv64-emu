import type { Extension } from "../extension";
import { decode } from "./decode";
import { execute } from "./execute";
import { M } from "./instruction";

export default class MExtension implements Extension {
  name = "M";
  instruction = M;
  decode = decode;
  execute = execute;
}
