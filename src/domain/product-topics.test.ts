import { describe, expect, it } from "vitest";
import { productTopics } from "./product-topics";
import type { SpecDef } from "./specs";

const def = (key: string, over: Partial<SpecDef>): SpecDef => ({
  key,
  type: "ENUM",
  facet: "CHECKBOX",
  labelEn: key,
  labelAr: `${key} ar`,
  filterable: true,
  required: false,
  ...over,
});
const tag = (slug: string, en = slug) => ({ slug, name: { en, ar: `${en} ar` } });
const run = (over: Partial<Parameters<typeof productTopics>[0]>) =>
  productTopics({
    defs: [],
    specs: {},
    tags: [],
    counts: [{ path: "components/cpus", tags: {}, specs: {} }],
    ...over,
  });

describe("the links under a product's facts", () => {
  it("open the category filtered by the specification, with its label", () => {
    const [topic] = run({
      defs: [def("socket", {})],
      specs: { socket: "AM5" },
      counts: [{ path: "components/cpus", tags: {}, specs: { socket: { counts: { AM5: 3 } } } }],
    });
    expect(topic).toEqual({
      label: { en: "socket", ar: "socket ar" },
      value: { kind: "text", text: { en: "AM5", ar: "AM5" } },
      path: "components/cpus",
      query: "?spec.socket=AM5",
    });
  });

  it("leave out what only this product has, what it lacks, ranges and long lists", () => {
    const defs = [
      def("socket", {}),
      def("tdp", { type: "NUMBER", facet: "RANGE" }),
      def("rgb", { type: "BOOLEAN", facet: "TOGGLE" }),
      def("mic", {}),
      def("fits", { type: "STRING_LIST" }),
    ];
    const specs = {
      socket: { counts: { AM5: 1 } },
      rgb: { count: 5 },
      mic: { counts: { None: 4 } },
      fits: { counts: { a: 9, b: 9, c: 9 } },
    };
    expect(
      run({
        defs,
        specs: { socket: "AM5", tdp: 65, rgb: false, mic: "None", fits: ["a", "b", "c"] },
        counts: [{ path: "p", tags: {}, specs }],
      }),
    ).toEqual([]);
  });

  it("do not repeat a specification as a tag, and never show the home page's own tag", () => {
    const topics = run({
      defs: [
        def("rgb", { type: "BOOLEAN", facet: "TOGGLE", labelEn: "RGB lighting" }),
        def("resolution", {}),
      ],
      specs: { rgb: true, resolution: "2560x1440" },
      tags: [tag("featured"), tag("rgb", "RGB"), tag("1440p"), tag("gaming", "Gaming")],
      counts: [
        {
          path: "monitors",
          tags: { featured: 9, rgb: 9, "1440p": 9, gaming: 9 },
          specs: { rgb: { count: 2 }, resolution: { counts: { "2560x1440": 2 } } },
        },
      ],
    });
    expect(topics.map((t) => t.query)).toEqual([
      "?spec.rgb=1",
      "?spec.resolution=2560x1440",
      "?tag=gaming",
    ]);
  });

  it("look in the wider category for a tag that is rare in the own one, and drop one nobody shares", () => {
    const topics = run({
      tags: [tag("quiet"), tag("lonely")],
      counts: [
        { path: "components/cooling", tags: { quiet: 1, lonely: 1 }, specs: {} },
        { path: "components", tags: { quiet: 4, lonely: 1 }, specs: {} },
      ],
    });
    expect(topics.map((t) => t.path + t.query)).toEqual(["components?tag=quiet"]);
  });
});
