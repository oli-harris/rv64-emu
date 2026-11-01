import type { Extension } from "../extension";
import { decode } from "./decode";
import { execute } from "./execute";
import { Privileged } from "./instructions";

export default class PrivilegedExtension implements Extension {
  name = "Privileged";
  instruction = Privileged;
  decode = decode;
  execute = execute;
}
