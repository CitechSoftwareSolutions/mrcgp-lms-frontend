/**
 * Sub-modules: a module may sit under one main module of the same course
 * (one level only). These helpers turn a flat module list, in the admin's
 * order, into main modules with their sub-modules.
 */

export interface ModuleGroup<T> {
  main: T;
  subs: T[];
}

/**
 * Main modules in their order, each with its sub-modules in theirs. A
 * sub-module whose main module is not in the list (for example, hidden from
 * students) is shown as a main module of its own rather than lost.
 */
export function groupModules<T>(
  modules: T[],
  getId: (m: T) => number,
  getParent: (m: T) => number | null | undefined
): ModuleGroup<T>[] {
  const ids = new Set(modules.map(getId));
  const isSub = (m: T) => {
    const parent = getParent(m);
    return parent != null && ids.has(parent);
  };
  return modules
    .filter((m) => !isSub(m))
    .map((main) => ({ main, subs: modules.filter((m) => getParent(m) === getId(main)) }));
}

/**
 * The modules for a dropdown: each main module followed by its sub-modules,
 * which are labelled "Main › Sub".
 */
export function moduleOptions<T>(
  modules: T[],
  getId: (m: T) => number,
  getParent: (m: T) => number | null | undefined,
  getName: (m: T) => string
): { module: T; label: string; isSub: boolean }[] {
  return groupModules(modules, getId, getParent).flatMap(({ main, subs }) => [
    { module: main, label: getName(main), isSub: false },
    ...subs.map((sub) => ({ module: sub, label: `${getName(main)} › ${getName(sub)}`, isSub: true })),
  ]);
}

/**
 * For a two-step module picker: the main modules, the main module the
 * selection belongs to (itself, or a sub-module's main module), and that main
 * module's sub-modules.
 */
export function moduleChoice<T>(
  modules: T[],
  getId: (m: T) => number,
  getParent: (m: T) => number | null | undefined,
  selected: number | string | ""
): { mains: T[]; mainId: number | ""; subs: T[] } {
  const groups = groupModules(modules, getId, getParent);
  const target = selected === "" ? NaN : Number(selected);
  const group = groups.find((g) => getId(g.main) === target || g.subs.some((s) => getId(s) === target));
  return {
    mains: groups.map((g) => g.main),
    mainId: group ? getId(group.main) : "",
    subs: group?.subs ?? [],
  };
}
