/**
 * Real photos in the sample catalog, by SKU. They are openly licensed (Wikimedia Commons), show exactly that model, and
 * were only made smaller. The files are in prisma/seed/photos, named after the SKU. Every licence but CC0 and the public
 * domain requires the name, the source and the licence to be shown, so the product page always shows all of them.
 * How to add one: docs/ASSETS.md.
 */
export type SeedPhoto = {
  credit: string;
  sourceUrl: string;
  license: string;
  licenseUrl: string | null;
  width: number;
  height: number;
};

export const photos: Readonly<Record<string, SeedPhoto>> = {
  "CPU-AMD-R5-7600": {
    credit: "Smial",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:AMD_Ryzen_5_7600_top_IMGP6773_smial_wp.jpg",
    license: "Free Art License",
    licenseUrl: "https://artlibre.org/licence/lal/en",
    width: 1400,
    height: 1400,
  },
  "CPU-AMD-R9-9950X": {
    credit: "4300streetcar",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:AMD_Ryzen_9_9950X_2.jpg",
    license: "CC BY 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by/4.0",
    width: 1400,
    height: 1400,
  },
  "GPU-INTEL-ARC-B580-LE-12G": {
    credit: "Jiahwang",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Intel_Arc_Battlemage_B580_Limited_Edition.jpg",
    license: "CC0",
    licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/deed.en",
    width: 1400,
    height: 1050,
  },
  "COOL-DEEPCOOL-AK400": {
    credit: "Qurren",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:DeepCool_AK400_1.jpg",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    width: 1050,
    height: 1400,
  },
  "COOL-NOCTUA-NH-D15": {
    credit: "Kaleb Kloppe",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:NH-D15_with_classic_fans.jpg",
    license: "CC BY 2.0",
    licenseUrl: "https://creativecommons.org/licenses/by/2.0",
    width: 1400,
    height: 1400,
  },
  "MOUSE-LOGITECH-G502-HERO": {
    credit: "Panthermail",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Logitech_G502_Hero.jpg",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    width: 1400,
    height: 788,
  },
  "MOUSE-LOGITECH-G305-LIGHTSPEED": {
    credit: "Julien Sinan",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Une_souris_Logitech_G305..jpg",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    width: 1400,
    height: 1050,
  },
  "CAM-LOGITECH-C920-HD-PRO": {
    credit: "Pmwiki1",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Webcam_01.jpg",
    license: "CC0",
    licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/deed.en",
    width: 1400,
    height: 933,
  },
  "MIC-LOGITECH-BLUE-YETI": {
    credit: "Evan-Amos",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Yeti-USB-Microphone.jpg",
    license: "Public domain",
    licenseUrl: null,
    width: 669,
    height: 1400,
  },
};
