const backgrounds = [
  {
    src: "/images/backgrounds/10c4e6351c354418a8397c8ae62fd153d3694017dbdbce10645987fb0bd8ebeb.png",
    leftPosition: "15% center",
    rightPosition: "85% center"
  },
  {
    src: "/images/backgrounds/275550df422f9021189ae10991a65a1da541b924b31d58adf5d557bbd6ab3c97.jpg",
    leftPosition: "20% center",
    rightPosition: "80% center"
  },
  {
    src: "/images/backgrounds/4697693c4c492ff84d98eabeeee95a9f0cbea8f2402f7724e065938cbfffc65a.jpg",
    leftPosition: "5% center",
    rightPosition: "95% center"
  },
  {
    src: "/images/backgrounds/58c3a33acb17a7a252b735185df42e7047201558af920264782c90d496994f91.jpg",
    leftPosition: "30% center",
    rightPosition: "90% center"
  },
  {
    src: "/images/backgrounds/7f689a13af474dd819a0ab960f1e19101be332dc149c1bc6d861ab05f1e87280.png",
    leftPosition: "30% center",
    rightPosition: "90% center"
  },
  {
    src: "/images/backgrounds/9746ef99d001139f9bf70bc809f2bab7958e77254e55f2c31ae1bc5de92a066c.jpg",
    leftPosition: "30% center",
    rightPosition: "90% center"
  },
  {
    src: "/images/backgrounds/cb7b02bc5ea60547fcd1d114ac835637ce5898397d8bca197eedfa5cdb205419.jpg",
    leftPosition: "5% center",
    rightPosition: "95% center"
  },
  {
    src: "/images/backgrounds/e50580609477d2c2c7ad945a163356c60748d61e25b746bd232571ff4bd56903.png",
    leftPosition: "25% center",
    rightPosition: "85% center"
  },
  {
    src: "/images/backgrounds/f0d5ba6d9d3e8d558b8a8b748a0f41fb727fd3bf1a206927d783db775b9be3ac.png",
    leftPosition: "10% center",
    rightPosition: "75% center"
  },
  {
    src: "/images/backgrounds/fb2cfe7001e4877dbc4d2c59c745c07a3ccf3c4967386bef83af6811a85173ee.png",
    leftPosition: "5% center",
    rightPosition: "95% center"
  },
  {
    src: "/images/backgrounds/ff8d6a86acd521cbb66e7b2db49625c570646661521efd2d95be9d33945888ed.png",
    leftPosition: "25% center",
    rightPosition: "75% center"
  }
];
function useScreenBackground() {
  const storageKey = "cubexmine:session-background";
  let savedBackground = null;
  let savedSource = null;
  try {
    savedSource = window.sessionStorage.getItem(storageKey);
    savedBackground =
      backgrounds.find((background) => background.src === savedSource) ?? null;
  } catch (error) {
    console.warn("Unable to read the selected background from session storage.", error);
  }
  const isReload =
    window.performance.getEntriesByType("navigation")[0]?.type === "reload";
  const availableBackgrounds =
    isReload && savedBackground
      ? backgrounds.filter((background) => background.src !== savedSource)
      : backgrounds;
  const selectedBackground =
    (isReload ? null : savedBackground) ??
    availableBackgrounds[
      Math.floor(Math.random() * availableBackgrounds.length)
    ] ??
    backgrounds[0];
  if (!selectedBackground) {
    throw new Error("No screen background images are configured.");
  }
  try {
    window.sessionStorage.setItem(storageKey, selectedBackground.src);
  } catch (error) {
    console.warn("Unable to save the selected background to session storage.", error);
  }
  return { selectedBackground };
}
export {
  useScreenBackground
};
