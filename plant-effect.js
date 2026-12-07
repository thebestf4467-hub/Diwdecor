/* MD Studio — Static Botanical Scene
   Main branch and its cast shadows remain fixed during page scrolling.
   Required image: /assets/plant-branch.png
*/
(() => {
  "use strict";

  if (document.querySelector(".md-botanical-scene")) return;

  const shadow = document.createElement("div");
  shadow.className = "md-botanical-cast-shadow";
  shadow.setAttribute("aria-hidden", "true");

  const scene = document.createElement("div");
  scene.className = "md-botanical-scene";
  scene.setAttribute("aria-hidden", "true");

  const source = "/assets/plant-branch.png";

  const shadowPlant = document.createElement("img");
  shadowPlant.className = "md-botanical-shadow-plant";
  shadowPlant.src = source;
  shadowPlant.alt = "";
  shadowPlant.setAttribute("aria-hidden", "true");

  const branch = document.createElement("img");
  branch.className = "md-botanical-base";
  branch.src = source;
  branch.alt = "";
  branch.setAttribute("aria-hidden", "true");

  scene.append(shadowPlant, branch);
  document.body.append(shadow, scene);
})();
