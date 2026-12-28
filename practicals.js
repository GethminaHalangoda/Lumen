/* ============================================================
   Lumen Practicals: A/L practicals as smooth 3D labs.
   This file: the Practicals page, the full-screen lab, and a small 3D engine on three.js
   (loaded only when a lab opens). Each practical lives in its own file (px-physics.js, px-chem.js)
   and registers itself with PX.register({...}).
   ============================================================ */
(function () {
  "use strict";
  const ver = (() => { try { return new URL(document.currentScript.src).searchParams.get("v") || ""; } catch (e) { return ""; } })();
  const q = s => s ? "?v=" + s : "";
  const $ = (s, el) => (el || document).querySelector(s);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };

  /* ---------- the practicals (more are added here as they are built) ---------- */
  const LIST = [
    {
      id: "vern1", file: ["px-heat.js", "px-mech.js", "px-meas.js"], subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 1",
      title: "ව’නියර කැලිපරය භාවිතය",
      en: "Using the vernier callipers", mins: 15, c1: "#f2f4f6", c2: "#d4dae1"
    },
    {
      id: "micro2", file: ["px-heat.js", "px-mech.js", "px-meas.js"], subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 2",
      title: "මයික්‍රෝමීටර ඉස්කුරුප්පු ආමානය භාවිතය",
      en: "Using the micrometer screw gauge", mins: 12, c1: "#eaf0fa", c2: "#c3d2ee"
    },
    {
      id: "sphero3", file: ["px-heat.js", "px-mech.js", "px-meas.js"], subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 3",
      title: "ගෝලමානය භාවිතය",
      en: "Using the spherometer", mins: 12, c1: "#eef6f8", c2: "#c8e2ea"
    },
    {
      id: "tmic4", file: ["px-heat.js", "px-mech.js", "px-meas.js"], subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 4",
      title: "චල අණ්වීක්ෂය භාවිතය",
      en: "Using the travelling microscope", mins: 12, c1: "#f1f1f6", c2: "#d2d2e4"
    },
    {
      id: "pgram5", file: ["px-heat.js", "px-mech2.js"], subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 5",
      title: "බල සමාන්තරාස්‍ර නියමය සත්‍යාපනය කිරීම සහ එය භාවිතයෙන් දෙන ලද වස්තුවක ස්කන්ධය සෙවීම",
      en: "Parallelogram of forces, and the mass of a body", mins: 15, c1: "#f6f2ea", c2: "#e2d3b8"
    },
    {
      id: "moment6", file: ["px-heat.js", "px-mech2.js"], subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 6",
      title: "ඝූර්ණ පිළිබඳ මූලධර්මය භාවිතයෙන් වස්තුවක ස්කන්ධය නිර්ණය කිරීම",
      en: "Mass of a body by the principle of moments", mins: 12, c1: "#f8f3e4", c2: "#eadbb0"
    },
    {
      id: "utube7", file: ["px-heat.js", "px-mech2.js"], subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 7",
      title: "U නළය භාවිතයෙන් ද්‍රවයක සාපේක්ෂ ඝනත්වය සෙවීම",
      en: "Relative density of a liquid with a U tube", mins: 12, c1: "#fdf8e6", c2: "#f1e2a8"
    },
    {
      id: "hare8", file: ["px-heat.js", "px-mech2.js"], subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 8",
      title: "හෙයාර් උපකරණය භාවිතයෙන් ද්‍රවයක සාපේක්ෂ ඝනත්වය සෙවීම",
      en: "Relative density of a liquid with Hare's apparatus", mins: 12, c1: "#eaf4fb", c2: "#bfdcf0"
    },
    {
      id: "float9", file: ["px-heat.js", "px-mech2.js"], subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 9",
      title: "බර යෙදූ පරීක්ෂා නළයක් භාවිතයෙන් ද්‍රවයක ඝනත්වය සෙවීම",
      en: "Density of a liquid with a weighted test tube", mins: 12, c1: "#eef7fb", c2: "#c8e4f1"
    },
    {
      id: "pend10", file: ["px-heat.js", "px-osc.js"], subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 10",
      title: "සරල අවලම්බය භාවිතයෙන් ගුරුත්වජ ත්වරණය සෙවීම",
      en: "g with a simple pendulum", mins: 15, c1: "#eef1fb", c2: "#c9d2f1"
    },
    {
      id: "spring11", file: ["px-heat.js", "px-osc.js"], subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 11",
      title: "හෙලික්සීය දුන්නකින් අවලම්බනය කර ඇති වස්තුවක ස්කන්ධය හා දෝලන කාලාවර්තය අතර සම්බන්ධතාව සත්‍යාපනය කිරීම",
      en: "Mass on a helical spring and its period", mins: 15, c1: "#f3f6f1", c2: "#d4e2cb"
    },
    {
      id: "sono12", file: ["px-heat.js", "px-osc.js"], subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 12",
      title: "ධ්වනිමානය භාවිතයෙන් සරසුලක සංඛ්‍යාතය සෙවීම",
      en: "Frequency of a tuning fork with the sonometer", mins: 15, c1: "#fbf3e9", c2: "#ecd3b0"
    },
    {
      id: "sono13", file: ["px-heat.js", "px-osc.js"], subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 13",
      title: "ධ්වනිමානය භාවිතයෙන් ඇදි කම්බියක සංඛ්‍යාතය සහ කම්පන දිග අතර සම්බන්ධතාව සත්‍යාපනය කිරීම",
      en: "Frequency and vibrating length of a string", mins: 12, c1: "#fcf0ea", c2: "#efcdb9"
    },
    {
      id: "tube14", file: ["px-heat.js", "px-osc.js"], subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 14",
      title: "සංවෘත නළයක් හා එක් සරසුලක් භාවිතයෙන් වාතයේ ධ්වනි ප්‍රවේගය සහ නළයේ ආන්ත ශෝධනය සෙවීම",
      en: "Speed of sound and end correction (one fork)", mins: 12, c1: "#eaf6fb", c2: "#bfe1ef"
    },
    {
      id: "tube15", file: ["px-heat.js", "px-osc.js"], subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 15",
      title: "සංවෘත නළයක් හා සරසුල් කට්ටලයක් භාවිතයෙන් වාතයේ ධ්වනි ප්‍රවේගය සහ නළයේ ආන්ත ශෝධනය සෙවීම",
      en: "Speed of sound and end correction (set of forks)", mins: 15, c1: "#e9f3fb", c2: "#bcd8ef"
    },
    {
      id: "depth16", file: ["px-heat.js", "px-optic.js"], subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 16",
      title: "චල අණ්වීක්ෂය හා වීදුරු කුට්ටියක් භාවිතයෙන් වීදුරුවල වර්තන අංකය සෙවීම",
      en: "Refractive index of glass by real and apparent depth", mins: 12, c1: "#eef8f9", c2: "#c6e7ec"
    },
    {
      id: "mindev17", file: ["px-heat.js", "px-optic.js"], subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 17",
      title: "ප්‍රිස්මයක් තුළින් සිදු වන කිරණයක අපගමනය පරීක්ෂා කර, එමඟින් ප්‍රිස්මයේ අවම අපගමන කෝණය සෙවීම",
      en: "Minimum deviation of a prism by the pin method", mins: 15, c1: "#f4f0fb", c2: "#dcd0f2"
    },
    {
      id: "prism", file: "px-physics.js", subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 18",
      title: "අවධි කෝණ ක්‍රමයෙන් ප්‍රිස්මයක් තනා ඇති ද්‍රව්‍යයෙහි වර්තන අංකය සෙවීම",
      en: "Refractive index of a prism by the critical angle method", mins: 12, c1: "#dbe9ff", c2: "#b9d3ff"
    },
    {
      id: "spec19", file: "px-spectro.js", subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 19",
      title: "වර්ණාවලිමානය සීරුමාරු කිරීම සහ එය භාවිතයෙන් ප්‍රිස්මයක වර්තක කෝණය සෙවීම",
      en: "Adjusting a spectrometer and finding the refracting angle of a prism", mins: 15, c1: "#e4e1ff", c2: "#c9c2ff"
    },
    {
      id: "spec20", file: "px-spectro.js", subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 20",
      title: "වර්ණාවලිමානය භාවිතයෙන් ප්‍රිස්මයක අවම අපගමන කෝණය සෙවීම සහ ප්‍රිස්මය තනා ඇති ද්‍රව්‍යයේ වර්තන අංකය සෙවීම",
      en: "Minimum deviation and refractive index with the spectrometer", mins: 12, c1: "#fff1d6", c2: "#ffd99a"
    },
    {
      id: "lens211", file: "px-lens.js", subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 21.1",
      title: "උත්තල කාචයක ප්‍රතිබිම්බවල පිහිටුම් සම්පාත ක්‍රමයෙන් ලබා ගැනීම සහ එමඟින් කාචයේ නාභීය දුර සෙවීම",
      en: "Convex lens: images by no-parallax and the focal length", mins: 15, c1: "#e3f6ff", c2: "#b8e4fb"
    },
    {
      id: "lens212", file: "px-lens.js", subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 21.2",
      title: "අවතල කාචයක ප්‍රතිබිම්බවල පිහිටුම් සම්පාත ක්‍රමයෙන් ලබා ගැනීම සහ එමඟින් කාචයේ නාභීය දුර සෙවීම",
      en: "Concave lens: images by no-parallax with a mirror strip", mins: 15, c1: "#e9ecff", c2: "#c3caff"
    },
    {
      id: "quill22", file: "px-gas.js", subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 22",
      title: "ක්විල් නළය භාවිතයෙන් වායුගෝලීය පීඩනය සෙවීම",
      en: "Atmospheric pressure with the Quill tube", mins: 15, c1: "#eef2f5", c2: "#cdd8e2"
    },
    {
      id: "charles23", file: "px-gas.js", subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 23",
      title: "නියත පීඩනයේ දී වායුවක පරිමාව හා උෂ්ණත්වය අතර සම්බන්ධතාව සත්‍යාපනය කිරීම",
      en: "Volume and temperature of a gas at constant pressure (Charles' law)", mins: 15, c1: "#fff0e6", c2: "#ffd2b3"
    },
    {
      id: "press24", file: "px-heat.js", subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 24",
      title: "නියත පරිමාවේ දී වායුවක පීඩනය සහ නිරපේක්ෂ උෂ්ණත්වය අතර සම්බන්ධතාව සත්‍යාපනය කිරීම",
      en: "Pressure and absolute temperature of a gas at constant volume", mins: 15, c1: "#f0ecff", c2: "#d5cbff"
    },
    {
      id: "mix25", file: "px-heat.js", subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 25",
      title: "මිශ්‍රණ ක්‍රමයෙන් ඝන ද්‍රව්‍යයක විශිෂ්ට තාප ධාරිතාව සෙවීම",
      en: "Specific heat capacity of a solid by the method of mixtures", mins: 15, c1: "#fdf0e4", c2: "#f3cfa9"
    },
    {
      id: "cool26", file: "px-heat.js", subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 26",
      title: "සිසිලන ක්‍රමයෙන් ද්‍රවයක විශිෂ්ට තාප ධාරිතාව සෙවීම",
      en: "Specific heat capacity of a liquid by the method of cooling", mins: 15, c1: "#e6f4ff", c2: "#bfe0ff"
    },
    {
      id: "ice27", file: "px-heat.js", subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 27",
      title: "මිශ්‍රණ ක්‍රමයෙන් අයිස්වල විලයනයේ විශිෂ්ට ගුප්ත තාපය සෙවීම",
      en: "Specific latent heat of fusion of ice by the method of mixtures", mins: 15, c1: "#e9fbff", c2: "#bdeef8"
    },
    {
      id: "steam28", file: ["px-heat.js", "px-heat2.js"], subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 28",
      title: "මිශ්‍රණ ක්‍රමයෙන් ජලයේ වාෂ්පීකරණයේ විශිෂ්ට ගුප්ත තාපය සෙවීම",
      en: "Specific latent heat of vaporization of water by the method of mixtures", mins: 15, c1: "#f1f5fb", c2: "#cfdcef"
    },
    {
      id: "dew29", file: ["px-heat.js", "px-heat2.js"], subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 29",
      title: "ඔප දැමූ කැලරිමීටරයක් ඇසුරෙන් වාතයේ සාපේක්ෂ ආර්ද්‍රතාව සෙවීම",
      en: "Relative humidity of air with a polished calorimeter", mins: 12, c1: "#eef7f6", c2: "#c4e6e1"
    },
    {
      id: "searle30", file: ["px-heat.js", "px-heat2.js"], subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 30",
      title: "ස’ල් ක්‍රමය මඟින් ලෝහයක තාප සන්නායකතාව සෙවීම",
      en: "Thermal conductivity of a metal by Searle's method", mins: 15, c1: "#fbf0e6", c2: "#efcfae"
    },
    {
      id: "cell31", file: ["px-heat.js", "px-elec.js"], subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 31",
      title: "වියළි කෝෂයක අභ්‍යන්තර ප්‍රතිරෝධය සහ විද්‍යුත්ගාමක බලය සෙවීම",
      en: "Internal resistance and e.m.f. of a dry cell", mins: 12, c1: "#e8f0ff", c2: "#c2d4fb"
    },
    {
      id: "bridge32", file: ["px-heat.js", "px-elec.js"], subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 32",
      title: "මීටර සේතුව භාවිතයෙන් ලෝහයක (Cu) ප්‍රතිරෝධයේ උෂ්ණත්ව සංගුණකය සෙවීම",
      en: "Temperature coefficient of resistance of copper with a metre bridge", mins: 15, c1: "#fdf3e7", c2: "#f1d6b0"
    },
    {
      id: "pot33", file: ["px-heat.js", "px-pot.js"], subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 33",
      title: "විභවමානය භාවිතයෙන් කෝෂ දෙකක විද්‍යුත්ගාමක බල සංසන්දනය කිරීම",
      en: "Comparing the e.m.f.s of two cells with the potentiometer", mins: 12, c1: "#eaf1ff", c2: "#c4d6fa"
    },
    {
      id: "pot34", file: ["px-heat.js", "px-pot.js"], subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 34",
      title: "විභවමානය භාවිතයෙන් කෝෂයක අභ්‍යන්තර ප්‍රතිරෝධය සෙවීම",
      en: "Internal resistance of a cell with the potentiometer", mins: 15, c1: "#eef0ff", c2: "#cdd1fb"
    },
    {
      id: "diode35", file: ["px-heat.js", "px-pot.js", "px-semi.js"], subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 35",
      title: "අර්ධ සන්නායක ඩයෝඩයක් සඳහා I-V වක්‍රය ලබා ගැනීම (ඉදිරි නැඹුරු සඳහා)",
      en: "I–V curve of a forward-biased semiconductor diode", mins: 12, c1: "#eef6ff", c2: "#c6dcf6"
    },
    {
      id: "tr36", file: ["px-heat.js", "px-pot.js", "px-semi.js"], subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 36",
      title: "ට්‍රාන්සිස්ටරයක් භාවිතයෙන් පොදු විමෝචක වින්‍යාසයේ දී Ib හා Ic අතර සංක්‍රමණික ලාක්ෂණික වක්‍රය ලබා ගැනීම",
      en: "Transfer characteristic IC–IB of a transistor (common emitter)", mins: 15, c1: "#f3eeff", c2: "#d9cbff"
    },
    {
      id: "gate37", file: ["px-heat.js", "px-pot.js", "px-semi.js"], subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 37",
      title: "සරල මූලික තාර්කික ද්වාරවල සත්‍යතා වගු පරීක්ෂණාත්මකව විමසා බැලීම හා ඒ මගින් දෙන ලද ද්වාර හඳුනා ගැනීම",
      en: "Truth tables of logic gates and identifying the gates", mins: 12, c1: "#e9f7ff", c2: "#bfe3f7"
    },
    {
      id: "young38", file: ["px-heat.js", "px-mech.js"], subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 38",
      title: "කම්බියක ආකාරයෙන් ඇති ලෝහයක (වානේ) යං මාපාංකය සෙවීම",
      en: "Young's modulus of steel in the form of a wire", mins: 15, c1: "#f1f3f6", c2: "#d3d9e1"
    },
    {
      id: "visc39", file: ["px-heat.js", "px-mech.js"], subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 39",
      title: "කේශික ප්‍රවාහ ක්‍රමයෙන් ද්‍රවයක (ජලයේ) දුස්ස්‍රාවිතා සංගුණකය සෙවීම (පොයිසෙල් සූත්‍රය ඇසුරෙන්)",
      en: "Viscosity of water by capillary flow (Poiseuille)", mins: 15, c1: "#e6f6ff", c2: "#b9e0f6"
    },
    {
      id: "slide40", file: ["px-heat.js", "px-mech.js", "px-surf.js"], subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 40",
      title: "අණ්වීක්ෂ කදාවක් භාවිතයෙන් ජලයේ පෘෂ්ඨික ආතතිය සෙවීම",
      en: "Surface tension of water with a microscope slide", mins: 12, c1: "#eefaf7", c2: "#c4ebe1"
    },
    {
      id: "cap41", file: ["px-heat.js", "px-mech.js", "px-surf.js"], subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 41",
      title: "කේශික උද්ගමන ක්‍රමයෙන් ජලයේ පෘෂ්ඨික ආතතිය සෙවීම",
      en: "Surface tension of water by capillary rise", mins: 15, c1: "#e8f4ff", c2: "#c0dcf7"
    },
    {
      id: "jaeger42", file: ["px-heat.js", "px-mech.js", "px-surf.js"], subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 42",
      title: "ජේගර් ක්‍රමයෙන් ද්‍රවයක පෘෂ්ඨික ආතතිය සෙවීම",
      en: "Surface tension of a liquid by Jaeger's method", mins: 15, c1: "#fff8e6", c2: "#f3e1a8"
    },
    {
      id: "cathode1", file: ["px-chem2.js", "px-chem11.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 1",
      title: "කැතෝඩ කිරණවල ගුණ ආදර්ශනය කිරීම",
      en: "Properties of cathode rays", mins: 10, c1: "#eefaf0", c2: "#bfe8c8"
    },
    {
      id: "vsepr2", file: ["px-chem2.js", "px-chem11.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 2",
      title: "ආකෘති මඟින් අණු සහ අයනවල හැඩ පෙන්නුම් කිරීම",
      en: "Shapes of molecules and ions (VSEPR models)", mins: 20, c1: "#fdeeee", c2: "#f2c6c6"
    },
    {
      id: "glass3", file: ["px-chem2.js", "px-chem3.js", "px-chem4.js", "px-chem6.js", "px-chem8.js", "px-chem12.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 3",
      title: "වීදුරු භාණ්ඩ පරිහරණය හා සිවු දඬු තුලාව පරිහරණය",
      en: "Glassware and the four beam balance", mins: 15, c1: "#eef4fb", c2: "#c9daf0"
    },
    {
      id: "std4", file: ["px-chem2.js", "px-chem3.js", "px-chem4.js", "px-chem6.js", "px-chem8.js", "px-chem12.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 4",
      title: "ප්‍රාමාණික ද්‍රාවණ පිළියෙල කිරීම",
      en: "Preparing a standard solution", mins: 12, c1: "#f1f7ef", c2: "#cfe5c6"
    },
    {
      id: "o2_5", file: ["px-chem2.js", "px-chem6.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 5",
      title: "වායුවක මවුලික පරිමාව පරීක්ෂණාත්මකව නිර්ණය කිරීම",
      en: "Molar volume of a gas (oxygen from KMnO₄)", mins: 15, c1: "#f6eefb", c2: "#ddc6ee"
    },
    {
      id: "mg6", file: ["px-chem2.js", "px-chem6.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 6",
      title: "හයිඩ්‍රජන්වල මවුලික පරිමාව භාවිතයෙන් මැග්නීසියම්වල සාපේක්ෂ පරමාණුක ස්කන්ධය පරීක්ෂණාත්මකව නිර්ණය කිරීම",
      en: "Relative atomic mass of Mg from the volume of hydrogen", mins: 15, c1: "#eef4fa", c2: "#cbdbec"
    },
    {
      id: "neut7", file: ["px-chem2.js", "px-chem6.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 7",
      title: "අම්ල - භස්ම උදාසීනීකරණ එන්තැල්පිය පරීක්ෂණාත්මකව නිර්ණය කිරීම",
      en: "Enthalpy of acid/base neutralisation", mins: 15, c1: "#fff1ea", c2: "#f8cdb6"
    },
    {
      id: "hess8", file: ["px-chem2.js", "px-chem6.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 8",
      title: "හෙස් නියමය පරීක්ෂණාත්මකව සත්‍යාපනය කිරීම",
      en: "Verifying Hess's law by experiment", mins: 20, c1: "#fdf0f0", c2: "#f2c4c4"
    },
    {
      id: "sblock9", file: ["px-chem2.js", "px-chem3.js", "px-chem6.js", "px-chem9.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 9",
      title: "වාතය, ජලය සහ අම්ල සමඟ s ගොනුවේ ලෝහවල ප්‍රතික්‍රියා සංසන්දනය",
      en: "Reactions of s block metals with air, water and acids", mins: 12, c1: "#f1f6fb", c2: "#cbdcee"
    },
    {
      id: "flame10", file: ["px-chem2.js", "px-chem6.js", "px-chem7.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 10",
      title: "පහන් සිළු පරීක්ෂාව මඟින් සංයෝගවල ඇති Li⁺, Na⁺, K⁺, Ca²⁺, Sr²⁺, Ba²⁺ මූලද්‍රව්‍ය හඳුනා ගැනීම",
      en: "Identifying elements in compounds by the flame test", mins: 12, c1: "#fff4e6", c2: "#ffd0a0"
    },
    {
      id: "anion11", file: ["px-chem2.js", "px-chem3.js", "px-chem6.js", "px-chem9.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 11",
      title: "ඇනායන හඳුනා ගැනීම (SO₄²⁻, SO₃²⁻, S₂O₃²⁻, S²⁻, CO₃²⁻, NO₃⁻)",
      en: "Identification of anions", mins: 15, c1: "#f7f5ee", c2: "#e3dcc4"
    },
    {
      id: "n2air12", file: ["px-chem2.js", "px-chem3.js", "px-chem6.js", "px-chem12.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 12",
      title: "වාතයේ නයිට්‍රජන් ඇති බව පරීක්ෂණාත්මකව පෙන්වීම",
      en: "Nitrogen in air: Mg₃N₂ and Nessler's reagent", mins: 10, c1: "#f6f3ee", c2: "#e3d8c4"
    },
    {
      id: "halide13", file: ["px-chem2.js", "px-chem3.js", "px-chem6.js", "px-chem7.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 13",
      title: "හේලයිඩ හඳුනා ගැනීම",
      en: "Identification of halides (Cl⁻, Br⁻, I⁻)", mins: 12, c1: "#fbf8e8", c2: "#eee3a8"
    },
    {
      id: "thio14", file: ["px-chem2.js", "px-chem4.js", "px-chem8.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 14",
      title: "KIO₃ හා KI භාවිත කර තයෝසල්ෆේට් ද්‍රාවණයක් ප්‍රමාණීකරණය කිරීම",
      en: "Standardising a thiosulphate solution with KIO₃ and KI", mins: 15, c1: "#f3f0ff", c2: "#cfc6f5"
    },
    {
      id: "ammonia15", file: ["px-chem2.js", "px-chem3.js", "px-chem6.js", "px-chem9.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 15",
      title: "ඇමෝනියා වායුව හා ඇමෝනියම් ලවණ හඳුනා ගැනීම",
      en: "Identification of ammonia gas and ammonium salts", mins: 10, c1: "#eef3fc", c2: "#c8d6f3"
    },
    {
      id: "solub16", file: ["px-chem2.js", "px-chem3.js", "px-chem6.js", "px-chem9.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 16",
      title: "s ගොනුවේ මූලද්‍රව්‍යවල ලවණ ද්‍රාව්‍යතා පරීක්ෂා කිරීම",
      en: "Solubility of salts of s block elements", mins: 15, c1: "#f6f7f2", c2: "#dfe3cf"
    },
    {
      id: "therm17", file: ["px-chem2.js", "px-chem3.js", "px-chem6.js", "px-chem9.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 17",
      title: "s ගොනුවේ මූලද්‍රව්‍යවල නයිට්‍රේට හා කාබනේට්වල තාප ස්ථායීතාව පරීක්ෂා කිරීම",
      en: "Thermal stability of s block carbonates, bicarbonates and nitrates", mins: 15, c1: "#fdf1ea", c2: "#f3cdb3"
    },
    {
      id: "dcol18", file: ["px-chem2.js", "px-chem3.js", "px-chem6.js", "px-chem9.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 18",
      title: "ජලීය මාධ්‍යයේ සංකීර්ණ අයනවල වර්ණ හඳුනා ගැනීම",
      en: "Colours of d block ions in aqueous solution", mins: 8, c1: "#eef7f3", c2: "#c6e6d6"
    },
    {
      id: "fe19", file: ["px-chem2.js", "px-chem4.js", "px-chem6.js", "px-chem8.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 19",
      title: "ආම්ලිකෘත පොටෑසියම් පර්මැංගනේට් භාවිතයෙන් ෆෙරස් අයන ද්‍රාවණයක සාන්ද්‍රණය නිර්ණය කිරීම",
      en: "Concentration of an Fe²⁺ solution with acidified KMnO₄", mins: 15, c1: "#fdeef6", c2: "#f1c0da"
    },
    {
      id: "mno20", file: ["px-chem2.js", "px-chem4.js", "px-chem6.js", "px-chem8.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 20",
      title: "ආම්ලිකෘත සම්මත K₂C₂O₄ ද්‍රාවණයක් මඟින් KMnO₄ ද්‍රාවණයක සාන්ද්‍රණය නිර්ණය කිරීම",
      en: "Standardising KMnO₄ with oxalate", mins: 20, c1: "#f8eef8", c2: "#e2bfe4"
    },
    {
      id: "cplx21", file: ["px-chem2.js", "px-chem3.js", "px-chem6.js", "px-chem9.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 21",
      title: "Cu(II), Ni(II) හා Co(II) හයිඩ්රොක්ලෝරික් අම්ලය හා ඇමෝනියා සමඟ සාදන සංයෝගවල වර්ණ ඔක්සිකරණ හා ඔක්සිහරණ ප්‍රතික්‍රියා ඇසුරෙන් නිරීක්ෂණය",
      en: "Colours of Cu(II), Ni(II), Co(II) with HCl and ammonia", mins: 10, c1: "#eef2fc", c2: "#c9d3f3"
    },
    {
      id: "mn22", file: ["px-chem2.js", "px-chem3.js", "px-chem6.js", "px-chem7.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 22",
      title: "+2, +4, +6 හා +7 ඔක්සිකරණ අවස්ථාවලට අනුරූප මැංගනීස් අයනවල වර්ණ නිරීක්ෂණය",
      en: "Oxidation states of manganese by redox reactions", mins: 10, c1: "#f8ecf8", c2: "#e3bfe3"
    },
    {
      id: "ions23", file: ["px-chem2.js", "px-chem3.js", "px-chem6.js", "px-chem7.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 23",
      title: "Ni²⁺, Fe²⁺, Fe³⁺, Cu²⁺ හා Cr³⁺ හඳුනා ගැනීමේ පරීක්ෂා",
      en: "Tests for Ni²⁺, Fe²⁺, Fe³⁺, Cu²⁺ and Cr³⁺ ions", mins: 15, c1: "#eaf6f0", c2: "#bfe3cf"
    },
    {
      id: "alkene24", file: ["px-chem2.js", "px-chem3.js", "px-chem6.js", "px-chem9.js", "px-chem10.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 24",
      title: "ඇල්කීන හා ඇල්කයිනවල ප්‍රතික්‍රියා හා ගුණාංග නිරීක්ෂණය",
      en: "Reactions of ethene and ethyne", mins: 12, c1: "#fdf3e4", c2: "#f2d6a8"
    },
    {
      id: "alcohol25", file: ["px-chem2.js", "px-chem3.js", "px-chem6.js", "px-chem9.js", "px-chem10.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 25",
      title: "ඇල්කොහොලවල ගුණ පරීක්ෂා කිරීම",
      en: "Properties of alcohols", mins: 12, c1: "#f2f7ee", c2: "#d3e6c4"
    },
    {
      id: "phenol26", file: ["px-chem2.js", "px-chem3.js", "px-chem6.js", "px-chem9.js", "px-chem10.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 26",
      title: "ෆීනෝල්වල ගුණ පරීක්ෂා කිරීම",
      en: "Properties of phenol", mins: 8, c1: "#f4eefa", c2: "#ddcdee"
    },
    {
      id: "carbonyl27", file: ["px-chem2.js", "px-chem3.js", "px-chem6.js", "px-chem9.js", "px-chem10.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 27",
      title: "ඇල්ඩිහයිඩ හා කීටෝන සඳහා පරීක්ෂා",
      en: "Tests for aldehydes and ketones", mins: 15, c1: "#fbf1e6", c2: "#efcfae"
    },
    {
      id: "acid28", file: ["px-chem2.js", "px-chem3.js", "px-chem6.js", "px-chem9.js", "px-chem10.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 28",
      title: "කාබොක්සිලික් අම්ලවල ගුණ පරීක්ෂා කිරීම",
      en: "Properties of carboxylic acids", mins: 12, c1: "#eef6f8", c2: "#c7e1e8"
    },
    {
      id: "aniline29", file: ["px-chem2.js", "px-chem3.js", "px-chem6.js", "px-chem9.js", "px-chem10.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 29",
      title: "ඇනිලීන් හඳුනා ගැනීමේ පරීක්ෂා",
      en: "Aniline: diazonium salt and an azo dye", mins: 10, c1: "#fdeee6", c2: "#f5c3a8"
    },
    {
      id: "mgrate", file: "px-chem.js", subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 30",
      title: "මැග්නීසියම් සහ අම්ල අතර ප්‍රතික්‍රියාවේ අම්ල සාන්ද්‍රණය ප්‍රතික්‍රියාවේ ශීඝ්‍රතාව කෙරෙහි බලපෑම පරීක්ෂණාත්මකව නිර්ණය කිරීම",
      en: "Effect of acid concentration on the rate of the Mg + HCl reaction", mins: 15, c1: "#dcf5ea", c2: "#b5e8d2"
    },
    {
      id: "thio31", file: "px-chem2.js", subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 31",
      title: "සෝඩියම් තයෝසල්ෆේට් සහ නයිට්‍රික් අම්ලය අතර ප්‍රතික්‍රියාවේ ශීඝ්‍රතාව කෙරෙහි ප්‍රතික්‍රියක සාන්ද්‍රණයේ බලපෑම පරීක්ෂණාත්මකව නිර්ණය කිරීම",
      en: "Effect of concentration on the rate of the Na₂S₂O₃ + HNO₃ reaction", mins: 15, c1: "#fff6d8", c2: "#f6e3a0"
    },
    {
      id: "clock32", file: "px-chem2.js", subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 32",
      title: "Fe³⁺ හා I⁻ අතර ප්‍රතික්‍රියාව සඳහා Fe³⁺ වලට සාපේක්ෂව ප්‍රතික්‍රියාවේ පෙළ පරීක්ෂණාත්මකව නිර්ණය කිරීම",
      en: "Order of the Fe³⁺ + I⁻ reaction (iodine clock)", mins: 15, c1: "#e2e6ff", c2: "#b9c3ff"
    },
    {
      id: "eq33", file: ["px-chem2.js", "px-chem3.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 33",
      title: "Fe³⁺/SCN⁻ පද්ධතිය උපයෝගි කර ගනිමින් ගතික සමතුලිතතාවේ පවත්නා පද්ධතියක ලාක්ෂණික ගුණ පරීක්ෂණාත්මකව අධ්‍යයනය කිරීම",
      en: "Dynamic equilibrium with Fe³⁺ and SCN⁻ (Le Chatelier)", mins: 12, c1: "#ffe9e3", c2: "#ffbfb0"
    },
    {
      id: "no2_34", file: ["px-chem2.js", "px-chem3.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 34",
      title: "NO₂/N₂O₄ සමතුලිත පද්ධතිය කෙරෙහි උෂ්ණත්වයේ බලපෑම පරීක්ෂණාත්මකව අධ්‍යයනය කිරීම",
      en: "Effect of temperature on the NO₂ / N₂O₄ equilibrium", mins: 12, c1: "#fbeee2", c2: "#e9c6a3"
    },
    {
      id: "ph35", file: ["px-chem2.js", "px-chem3.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 35",
      title: "pH අගය පරීක්ෂා කිරීමෙන් ජලීය ලවණ ද්‍රාවණවල ආම්ලික, භාස්මික, උදාසීන ස්වභාවය පරීක්ෂණාත්මකව නිර්ණය කිරීම",
      en: "Acidic, basic or neutral salts by pH", mins: 12, c1: "#eefbe9", c2: "#c9efb9"
    },
    {
      id: "tit36", file: ["px-chem2.js", "px-chem3.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 36",
      title: "ෆීනොප්තලීන් සහ මෙතිල් ඔරේන්ජ් භාවිත කර සෝඩියම් කාබනේට් හා හයිඩ්රොක්ලෝරික් අම්ලය අතර අනුමාපනය",
      en: "Na₂CO₃ + HCl titration with two indicators", mins: 12, c1: "#fff0f6", c2: "#ffc7df"
    },
    {
      id: "ksp37", file: ["px-chem2.js", "px-chem4.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 37",
      title: "කැල්සියම් හයිඩ්‍රොක්සයිඩ්වල ද්‍රාව්‍යතා ගුණිතය පරීක්ෂණාත්මකව නිර්ණය කිරීම",
      en: "Solubility product of Ca(OH)₂ (common ion, temperature and pH)", mins: 15, c1: "#f3f6ec", c2: "#d9e6c3"
    },
    {
      id: "kd38", file: ["px-chem2.js", "px-chem4.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 38",
      title: "ජලය හා බියුටනෝල් අතර එතනොයික් අම්ලයේ ව්‍යාප්ති සංගුණකය පරීක්ෂණාත්මකව නිර්ණය කිරීම",
      en: "Distribution coefficient of ethanoic acid between water and butan-1-ol", mins: 15, c1: "#fff7e6", c2: "#f7dca5"
    },
    {
      id: "metal39", file: ["px-chem2.js", "px-chem4.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 39",
      title: "සුලභ ලෝහ කීපයක් විද්‍යුත් රසායනික ශ්‍රේණියේ පවතින සාපේක්ෂ ස්ථානය පරීක්ෂණාත්මකව නිර්ණය කිරීම",
      en: "Relative positions of metals in the electrochemical series", mins: 15, c1: "#e8f2ff", c2: "#bcd6f7"
    },
    {
      id: "agcl40", file: ["px-chem2.js", "px-chem4.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 40",
      title: "සම්මත Ag(s), AgCl(s)/Cl⁻(aq) ඉලෙක්ට්‍රෝඩය පිළියෙල කිරීම",
      en: "Preparing a standard Ag/AgCl reference electrode", mins: 12, c1: "#f1f1f4", c2: "#d4d5dd"
    },
    {
      id: "soap41", file: ["px-chem2.js", "px-chem4.js", "px-chem5.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 41",
      title: "විද්‍යාගාරයේ දී සබන් සාම්පලයක් පිළියෙල කිරීම",
      en: "Preparing a soap sample in the laboratory", mins: 15, c1: "#fdf8ec", c2: "#efe2bf"
    },
    {
      id: "steam42", file: ["px-chem2.js", "px-chem4.js", "px-chem5.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 42",
      title: "හුමාල ආසවනය භාවිත කර කුරුඳු කොළවලින් කුරුඳු තෙල් නිස්සාරණය",
      en: "Extracting essential oil (cinnamon) by steam distillation", mins: 15, c1: "#f5f1e8", c2: "#dccfb3"
    },
    {
      id: "bio43", file: ["px-chem2.js", "px-chem4.js", "px-chem5.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 43",
      title: "ජෛව ඩීසල් නිෂ්පාදනය",
      en: "Preparing biodiesel", mins: 12, c1: "#fbf6e2", c2: "#ecdc9c"
    },
    {
      id: "vin44", file: ["px-chem2.js", "px-chem4.js", "px-chem5.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 44",
      title: "විනාකිරිවල ඇසිටික් අම්ල ප්‍රතිශතය නිර්ණය කිරීම",
      en: "Percentage of acetic acid in vinegar", mins: 12, c1: "#fff2f7", c2: "#f6c9dc"
    },
    {
      id: "do45", file: ["px-chem2.js", "px-chem4.js", "px-chem5.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 45",
      title: "වින්ක්ලර් ක්‍රමයෙන් ජලයේ ද්‍රාවිත ඔක්සිජන් මට්ටම නිර්ණය කිරීම",
      en: "Dissolved oxygen in water by the Winkler method", mins: 15, c1: "#eaf3ff", c2: "#bcd3f2"
    },
    {
      id: "food_b1", file: ["px-chem2.js", "px-chem3.js", "px-chem6.js", "px-chem9.js", "px-bio.js", "px-bio1.js"], subject: "biology", subj: "ජීව විද්‍යාව", no: "පරීක්ෂණ අංක 1",
      title: "සරල විද්‍යාගාර පරීක්ෂණ යොදා ගනිමින් පිෂ්ටය, නිර්ඔක්සිහාරක සීනි, ඔක්සිහාරක සීනි, ප්‍රෝටීන හා ලිපිඩ හඳුනා ගැනීම",
      en: "Food tests: starch, sugars, proteins and lipids", mins: 15, c1: "#fdeee0", c2: "#f6cfa6"
    },
    {
      id: "scope_b2", file: ["px-chem2.js", "px-bio.js"], subject: "biology", subj: "ජීව විද්‍යාව", no: "පරීක්ෂණ අංක 2",
      title: "ආලෝක අණ්වීක්ෂයේ කොටස් සහ එහි කෘත්‍ය හඳුනා ගැනීම හා නිදර්ශක නිරීක්ෂණය සඳහා අණ්වීක්ෂය භාවිතය",
      en: "Parts of the light microscope and using it", mins: 15, c1: "#e9f6ec", c2: "#bfe3c8"
    },
    {
      id: "em_b3", file: ["px-chem2.js", "px-bio.js", "px-bio4.js", "px-bio7.js"], subject: "biology", subj: "ජීව විද්‍යාව", no: "පරීක්ෂණ අංක 3",
      title: "සෛලීය සංඝටකවල ව්‍යුහ අවබෝධ කර ගැනීම සඳහා ඉලෙක්ට්‍රෝන අණ්වීක්ෂීය ඡායාරූප භාවිතය",
      en: "Electron micrographs of cells", mins: 20, c1: "#eceff3", c2: "#c3cad4"
    },
    {
      id: "divide_b4", file: ["px-chem2.js", "px-bio.js", "px-bio4.js"], subject: "biology", subj: "ජීව විද්‍යාව", no: "පරීක්ෂණ අංක 4",
      title: "අණ්වීක්ෂීය කදා භාවිතයෙන් අනූනනයේ සහ ඌනනයේ විවිධ අවස්ථා හඳුනා ගැනීම",
      en: "Stages of mitosis and meiosis", mins: 20, c1: "#fbe9f3", c2: "#e6b7d2"
    },
    {
      id: "amylase_b5", file: ["px-chem2.js", "px-chem3.js", "px-chem6.js", "px-bio.js", "px-bio1.js"], subject: "biology", subj: "ජීව විද්‍යාව", no: "පරීක්ෂණ අංක 5",
      title: "එන්සයිම ක්‍රියාකාරීත්වය ආදර්ශනය සහ එන්සයිම ප්‍රතික්‍රියාවේ ශීඝ්‍රතාව කෙරෙහි උෂ්ණත්වයේ බලපෑම නිර්ණය කිරීම සඳහා විද්‍යාගාර පරීක්ෂණ (පිෂ්ටය - ඇමයිලේස්)",
      en: "Starch and amylase: effect of temperature on enzyme rate", mins: 20, c1: "#efeafd", c2: "#cfc3f5"
    },
    {
      id: "audus_b6", file: ["px-chem2.js", "px-chem3.js", "px-chem6.js", "px-bio.js", "px-bio2.js"], subject: "biology", subj: "ජීව විද්‍යාව", no: "පරීක්ෂණ අංක 6",
      title: "අවුඩස් උපකරණය භාවිතයෙන් නිදහස් කෙරෙන ඔක්සිජන් ප්‍රමාණය අනුව ප්‍රභාසංශ්ලේෂණ ශීඝ්‍රතාව නිර්ණය කිරීම",
      en: "Audus apparatus: rate of photosynthesis", mins: 20, c1: "#e6f7e4", c2: "#b4e0ae"
    },
    {
      id: "leaf_b7", file: ["px-chem2.js", "px-bio.js", "px-bio4.js", "px-bio5.js"], subject: "biology", subj: "ජීව විද්‍යාව", no: "පරීක්ෂණ අංක 7",
      title: "ප්‍රභාසංශ්ලේෂණය සඳහා ඇති අනුවර්තනවලට විශේෂ අවධානය යොමු කරමින් C₃ සහ C₄ ශාක පත්‍ර හරස්කඩ ඡේද අණ්වීක්ෂීය නිරීක්ෂණය",
      en: "C3 and C4 leaf sections", mins: 15, c1: "#e9f6df", c2: "#b9dd9c"
    },
    {
      id: "resp_b8", file: ["px-chem2.js", "px-chem3.js", "px-chem6.js", "px-bio.js", "px-bio2.js"], subject: "biology", subj: "ජීව විද්‍යාව", no: "පරීක්ෂණ අංක 8",
      title: "ප්‍රරෝහණය වන බීජ යොදා ගනිමින් ශ්වසන ශීඝ්‍රතාව සහ ශ්වසන ලබ්ධිය නිර්ණය කිරීම",
      en: "Respirometer: respiration of germinating seeds and RQ", mins: 20, c1: "#fdeaea", c2: "#f3bcbc"
    },
    {
      id: "cyano_b9", file: ["px-chem2.js", "px-bio.js", "px-bio4.js"], subject: "biology", subj: "ජීව විද්‍යාව", no: "පරීක්ෂණ අංක 9",
      title: "ආලෝක අණ්වීක්ෂයෙන් නිරීක්ෂණය කර බැක්ටීරියා සහ සයනොබැක්ටීරියා අතර වෙනස හඳුනා ගැනීම",
      en: "Bacteria and cyanobacteria under the microscope", mins: 15, c1: "#e5f5ee", c2: "#aedcc6"
    },
    {
      id: "emcyano_b10", file: ["px-chem2.js", "px-bio.js", "px-bio4.js", "px-bio7.js"], subject: "biology", subj: "ජීව විද්‍යාව", no: "පරීක්ෂණ අංක 10",
      title: "බැක්ටීරියා සහ සයනොබැක්ටීරියාවල රූපවිද්‍යාත්මක ලක්ෂණ අධ්‍යයනය සඳහා ඉලෙක්ට්‍රෝන අණ්වීක්ෂීය ඡායාරූප භාවිතය",
      en: "Electron micrographs of bacteria and cyanobacteria", mins: 15, c1: "#e8f0ef", c2: "#b7cfcb"
    },
    {
      id: "protist_b11", file: ["px-chem2.js", "px-bio.js", "px-bio4.js", "px-bio6.js", "px-bio8.js", "px-bio11.js"], subject: "biology", subj: "ජීව විද්‍යාව", no: "පරීක්ෂණ අංක 11",
      title: "Euglena (යුග්ලිනා), Paramecium (පැරමීසියම්), Amoeba (ඇමීබා), Ulva (උල්වා), Diatoms (ඩයටම), Sargassum (සාර්ගැස්ම්) සහ Gelidium (ජෙලිඩියම්) ජීවීන්ගේ රූප විද්‍යාත්මක ලක්ෂණ නිරීක්ෂණය",
      en: "Protists and algae", mins: 30, c1: "#e9f5dc", c2: "#b5d68b"
    },
    {
      id: "plants_b12", file: ["px-chem2.js", "px-bio.js", "px-bio4.js", "px-bio6.js", "px-bio8.js", "px-bio11.js", "px-bio12.js"], subject: "biology", subj: "ජීව විද්‍යාව", no: "පරීක්ෂණ අංක 12",
      title: "Hepatophyta (හෙපටොෆයිටා), Bryophyta (බ්‍රයෝෆයිටා), Anthocerophyta (ඇන්තොසෙරොෆයිටා), Pterophyta (ටෙරොෆයිටා), Lycophyta (ලයිකොෆයිටා), Cycadophyta (සයිකැඩොෆයිටා), Gnetophyta (නිටොෆයිටා), Coniferophyta (කොනිෆෙරොෆයිටා), Anthophyta (ඇන්තොෆයිටා) වංශ හා Monocotyledoneae (ඒකබීජ පත්‍රී) සහ Dicotyledoneae (ද්විබීජ පත්‍රී) කාණ්ඩවලට අයත් ජීවීන්ගේ රූපවිද්‍යාත්මක ලක්ෂණ නිරීක්ෂණය",
      en: "Plants from liverworts to flowering plants", mins: 40, c1: "#e4f4e2", c2: "#a5d3a0"
    },
    {
      id: "fungi_b13", file: ["px-chem2.js", "px-bio.js", "px-bio4.js", "px-bio6.js", "px-bio8.js", "px-bio11.js"], subject: "biology", subj: "ජීව විද්‍යාව", no: "පරීක්ෂණ අංක 13",
      title: "Chytridiomycota (ක්‍රිට්‍රිඩියොමයිකෝටා), Zygomycota (සයිගොමයිකෝටා), Ascomycota (ඇස්කොමයිකෝටා), Basidiomycota (බැසිඩියොමයිකෝටා) වංශවල ජීවීන්ගේ ලාක්ෂණික ලක්ෂණ නිරීක්ෂණය",
      en: "The four phyla of fungi", mins: 20, c1: "#f7efe2", c2: "#dcc6a0"
    },
    {
      id: "inverts_b14", file: ["px-chem2.js", "px-bio.js", "px-bio4.js", "px-bio6.js", "px-bio8.js", "px-bio11.js", "px-bio13.js"], subject: "biology", subj: "ජීව විද්‍යාව", no: "පරීක්ෂණ අංක 14",
      title: "Cnidaria (නිඩාරියා), Platyhelminthes (ප්ලැටිහෙල්මින්තෙස්), Nematoda (නෙමටෝඩා), Annelida (ඇනෙලිඩා), Arthropoda (ආත්‍රෝපෝඩා), Mollusca (මොලුස්කා) සහ Echinodermata (එකයිනොඩමේටා) වංශවල ජීවීන්ගේ රූපවිද්‍යාත්මක ලක්ෂණ නිරීක්ෂණය",
      en: "Animals without backbones and a dichotomous key", mins: 35, c1: "#fdeee0", c2: "#f0c096"
    },
    {
      id: "verts_b15", file: ["px-chem2.js", "px-bio.js", "px-bio4.js", "px-bio6.js", "px-bio8.js", "px-bio11.js", "px-bio13.js"], subject: "biology", subj: "ජීව විද්‍යාව", no: "පරීක්ෂණ අංක 15",
      title: "Osteichthyes, Chondrichthyes, Amphibia, Reptilia, Aves සහ Mammalia යන වර්ගවල දර්ශීය ජීවීන්ගේ ලාක්ෂණික ලක්ෂණ නිරීක්ෂණය",
      en: "Classes of vertebrates", mins: 30, c1: "#e3f0f7", c2: "#a3c9de"
    },
    {
      id: "tissue_b16", file: ["px-chem2.js", "px-bio.js", "px-bio4.js", "px-bio5.js"], subject: "biology", subj: "ජීව විද්‍යාව", no: "පරීක්ෂණ අංක 16",
      title: "ආලෝක අණ්වීක්ෂය භාවිතයෙන් ශාක පටකවල සෛල ප්‍රභේදවල විශේෂ ලක්ෂණ හඳුනා ගැනීම",
      en: "Cell types of plant tissues", mins: 20, c1: "#eaf5ea", c2: "#b5dcb8"
    },
    {
      id: "primary_b17", file: ["px-chem2.js", "px-bio.js", "px-bio4.js", "px-bio5.js"], subject: "biology", subj: "ජීව විද්‍යාව", no: "පරීක්ෂණ අංක 17",
      title: "ද්වි බීජපත්‍රි හා ඒක බීජපත්‍රි ප්‍රාථමික මුල හා ප්‍රාථමික කඳේ හරස්කඩ ඡේද නිරීක්ෂණය",
      en: "Primary stem and root sections", mins: 20, c1: "#fbeef0", c2: "#ecc0c8"
    },
    {
      id: "wood_b18", file: ["px-chem2.js", "px-bio.js", "px-bio4.js", "px-bio5.js"], subject: "biology", subj: "ජීව විද්‍යාව", no: "පරීක්ෂණ අංක 18",
      title: "ද්විබීජපත්‍රි කාෂ්ඨයේ/දැවයේ හරස්කඩවල අණ්වීක්ෂීය හා මහේක්ෂීය ව්‍යූහ අධ්‍යයනය",
      en: "Secondary thickening and wood", mins: 15, c1: "#fdf3dc", c2: "#ecd08e"
    },
    {
      id: "stoma_b19", file: ["px-chem2.js", "px-bio.js", "px-bio4.js"], subject: "biology", subj: "ජීව විද්‍යාව", no: "පරීක්ෂණ අංක 19",
      title: "ආලෝක අන්වීක්ෂය භාවිතයෙන් පූටිකා හා වාසිදුරුවල ව්‍යූහය නිරීක්ෂණය",
      en: "Stomata and lenticels", mins: 15, c1: "#eef6e0", c2: "#c5dda0"
    },
    {
      id: "rhoeo_b20", file: ["px-chem2.js", "px-chem3.js", "px-chem6.js", "px-bio.js", "px-bio3.js"], subject: "biology", subj: "ජීව විද්‍යාව", no: "පරීක්ෂණ අංක 20",
      title: "Rhoeo (Tradescantia) අපිචර්මීය සිවිවල ද්‍රාව්‍ය විභවය නිර්ණය කිරීම",
      en: "Solute potential of Rhoeo epidermal cells (plasmolysis)", mins: 25, c1: "#f7e8f8", c2: "#dcb4e2"
    },
    {
      id: "waterpot_b21", file: ["px-chem2.js", "px-chem3.js", "px-chem6.js", "px-bio.js", "px-bio3.js"], subject: "biology", subj: "ජීව විද්‍යාව", no: "පරීක්ෂණ අංක 21",
      title: "Alocasia (හබරල), පත්‍ර වෘන්තවල/ අර්තාපල් ආකන්ද තීරුවල ජල විභවය නිර්ණය",
      en: "Water potential of Alocasia petiole and potato tuber", mins: 25, c1: "#fbf3dc", c2: "#ecd694"
    },
    {
      id: "potometer_b22", file: ["px-chem2.js", "px-chem3.js", "px-chem6.js", "px-bio.js", "px-bio3.js"], subject: "biology", subj: "ජීව විද්‍යාව", no: "පරීක්ෂණ අංක 22",
      title: "පානමානය භාවිතයෙන් ශාක පත්‍ර හා ප්‍රරෝහවල උත්ස්වේදන ශීඝ්‍රතාව නිර්ණය",
      en: "Ganong's potometer: rate of transpiration", mins: 15, c1: "#e3f3fb", c2: "#acd8ee"
    },
    {
      id: "animal_b23", file: ["px-chem2.js", "px-bio.js", "px-bio4.js", "px-bio6.js"], subject: "biology", subj: "ජීව විද්‍යාව", no: "පරීක්ෂණ අංක 23",
      title: "විවිධ සත්ත්ව පටක අණ්වීක්ෂයෙන් නිරීක්ෂණය කිරීම සහ ඒවා හඳුනා ගැනීම",
      en: "Animal tissues under the microscope", mins: 30, c1: "#fcebf1", c2: "#efbfd0"
    },
    {
      id: "digest_b24", file: ["px-chem2.js", "px-bio.js", "px-bio4.js", "px-bio6.js", "px-bio8.js"], subject: "biology", subj: "ජීව විද්‍යාව", no: "පරීක්ෂණ අංක 24",
      title: "රූපසටහන් හා ආකෘති භාවිත කරමින් මානව ආහාර ජීරණ පද්ධතියේ ව්‍යුහය විස්තර කිරීම",
      en: "The human digestive system", mins: 25, c1: "#fdece6", c2: "#f0c0ae"
    },
    {
      id: "circ_b25", file: ["px-chem2.js", "px-bio.js", "px-bio4.js", "px-bio6.js", "px-bio8.js", "px-bio9.js"], subject: "biology", subj: "ජීව විද්‍යාව", no: "පරීක්ෂණ අංක 25",
      title: "නිදර්ශක/ ආකෘති සහ රූපසටහන් භාවිතයෙන් මිනිස් රුධිර සංසරණ පද්ධතිය සංවිධානය වී ඇති ආකාරය විස්තර කිරීම",
      en: "The heart and circulation", mins: 25, c1: "#fde8e8", c2: "#efb0b0"
    },
    {
      id: "breath_b26", file: ["px-chem2.js", "px-bio.js", "px-bio4.js", "px-bio6.js", "px-bio8.js", "px-bio9.js"], subject: "biology", subj: "ජීව විද්‍යාව", no: "පරීක්ෂණ අංක 26",
      title: "රූප සටහන් හා ආකෘති භාවිතයෙන් මානව ශ්වසන පද්ධතිය අධ්‍යයනය සහ ව්‍යායාම මඟින් ශ්වසන වේගයට හා නාඩි වේගයට ඇති බලපෑම නිරික්ෂණය",
      en: "The respiratory system and the effect of exercise", mins: 25, c1: "#e6f3fb", c2: "#b0d6ee"
    },
    {
      id: "excr_b27", file: ["px-chem2.js", "px-bio.js", "px-bio4.js", "px-bio6.js", "px-bio8.js", "px-bio10.js"], subject: "biology", subj: "ජීව විද්‍යාව", no: "පරීක්ෂණ අංක 27",
      title: "චාට් සටහන් (charts) හා රූපසටහන් භාවිතයෙන් සතුන්ගේ ප්‍රධාන බහිස්ස්‍රාවි ව්‍යූහ විස්තර කිරීම",
      en: "Excretory structures of animals", mins: 30, c1: "#fdf4dc", c2: "#ecd394"
    },
    {
      id: "nerve_b28", file: ["px-chem2.js", "px-bio.js", "px-bio4.js", "px-bio6.js", "px-bio8.js", "px-bio10.js"], subject: "biology", subj: "ජීව විද්‍යාව", no: "පරීක්ෂණ අංක 28",
      title: "ආකෘති/ රූපසටහන් භාවිතයෙන් මානව ස්නායු පද්ධතියේ සංවිධානය විස්තර කිරීම",
      en: "The human nervous system", mins: 25, c1: "#fbeae8", c2: "#e6b8b3"
    },
    {
      id: "sense_b29", file: ["px-chem2.js", "px-bio.js", "px-bio4.js", "px-bio6.js", "px-bio8.js", "px-bio10.js", "px-bio11.js", "px-bio14.js"], subject: "biology", subj: "ජීව විද්‍යාව", no: "පරීක්ෂණ අංක 29",
      title: "ආකෘති/ රූපසටහන්/ වගු භාවිතයෙන් මානව සංවේදි ව්‍යූහ විස්තර කිරීම",
      en: "Human sensory receptors", mins: 25, c1: "#fbeaf0", c2: "#e8b4c8"
    },
    {
      id: "eyeear_b30", file: ["px-chem2.js", "px-bio.js", "px-bio4.js", "px-bio6.js", "px-bio8.js", "px-bio10.js", "px-bio11.js", "px-bio14.js"], subject: "biology", subj: "ජීව විද්‍යාව", no: "පරීක්ෂණ අංක 30",
      title: "වගු/ රූපසටහන් හා ආකෘති භාවිතයෙන් මිනිස් ඇසෙහි හා කනෙහි ව්‍යූහය විස්තර කිරීම",
      en: "The human eye and ear", mins: 25, c1: "#e6eefb", c2: "#aac3ec"
    },
    {
      id: "male_b31", file: ["px-chem2.js", "px-bio.js", "px-bio4.js", "px-bio6.js", "px-bio8.js", "px-bio10.js", "px-bio11.js", "px-bio15.js"], subject: "biology", subj: "ජීව විද්‍යාව", no: "පරීක්ෂණ අංක 31",
      title: "ආකෘති හා රූපසටහන් භාවිතයෙන් පුරුෂ ප්‍රජනක පද්ධතියේ ප්‍රධාන සංඝටක හඳුනා ගැනීම",
      en: "The male reproductive system", mins: 20, c1: "#e8edf6", c2: "#b1c0dc"
    },
    {
      id: "female_b32", file: ["px-chem2.js", "px-bio.js", "px-bio4.js", "px-bio6.js", "px-bio8.js", "px-bio10.js", "px-bio11.js", "px-bio15.js"], subject: "biology", subj: "ජීව විද්‍යාව", no: "පරීක්ෂණ අංක 32",
      title: "ආකෘති හා රූපසටහන් භාවිතයෙන් ස්ත්‍රී ප්‍රජනක පද්ධතියේ ප්‍රධාන සංඝටක හඳුනා ගැනීම",
      en: "The female reproductive system", mins: 20, c1: "#fbe9ea", c2: "#eab6ba"
    },
    {
      id: "skull_b33", file: ["px-chem2.js", "px-bio.js", "px-bio4.js", "px-bio6.js", "px-bio8.js", "px-bio11.js", "px-bio16.js"], subject: "biology", subj: "ජීව විද්‍යාව", no: "පරීක්ෂණ අංක 33",
      title: "ආකෘති/ රූපසටහන්/ නිදර්ශක භාවිතයෙන් මිනිස් හිස්කබලෙහි හා කශේරුවෙහි දළ ව්‍යූහය එහි විවිධ කොටස්වල කෘත්‍යවලට අදාළ ව විස්තර කිරීම",
      en: "The human skull and vertebral column", mins: 30, c1: "#f6f1e4", c2: "#ddceaa"
    },
    {
      id: "limb_b34", file: ["px-chem2.js", "px-bio.js", "px-bio4.js", "px-bio6.js", "px-bio8.js", "px-bio11.js", "px-bio16.js"], subject: "biology", subj: "ජීව විද්‍යාව", no: "පරීක්ෂණ අංක 34",
      title: "නිදර්ශක/ ආකෘති/ රූපසටහන් භාවිතයෙන් ගාත්‍රාසැකිල්ල පැහැදිලි කිරීම",
      en: "The human appendicular skeleton", mins: 25, c1: "#f3efe6", c2: "#d2c5a8"
    },
    {
      id: "steril_b35", file: ["px-chem2.js", "px-bio.js", "px-bio4.js", "px-bio6.js", "px-bio8.js", "px-bio11.js", "px-bio17.js"], subject: "biology", subj: "ජීව විද්‍යාව", no: "පරීක්ෂණ අංක 35",
      title: "ජලය, රෝපණ මාධ්‍ය, වීදුරු උපකරණ, තාප අස්ථායී ද්‍රව්‍ය හා ආමුකුලන කටු ජීවාණුහරණ ශිල්ප ක්‍රම පුහුණු වීම",
      en: "Sterilization techniques", mins: 25, c1: "#fdeadf", c2: "#f2b795"
    },
    {
      id: "culture_b36", file: ["px-chem2.js", "px-bio.js", "px-bio4.js", "px-bio6.js", "px-bio8.js", "px-bio11.js", "px-bio17.js"], subject: "biology", subj: "ජීව විද්‍යාව", no: "පරීක්ෂණ අංක 36",
      title: "සරල රෝපණ මාධ්‍යයක් පිළියෙල කිරීම (පෝෂ්‍ය ඒගාර් හා අර්තාපල් ඩෙක්ස්ට්‍රෝස් ඒගාර්), රා සාම්පලයකින්/යෝගට් සාම්පලයකින් ආමුකුලනය (Inoculate) කිරීම සහ ක්ෂුද්‍රජීවී ඝනාවාස නිරීක්ෂණය කිරීම",
      en: "Culture medium, inoculation and colonies", mins: 30, c1: "#fbf3dc", c2: "#e9d08a"
    },
    {
      id: "stain_b37", file: ["px-chem2.js", "px-bio.js", "px-bio4.js", "px-bio6.js", "px-bio8.js", "px-bio11.js", "px-bio17.js"], subject: "biology", subj: "ජීව විද්‍යාව", no: "පරීක්ෂණ අංක 37",
      title: "සරල වර්ණකයක් (මෙතිලීන් බ්ලූ) යොදා ගනිමින් යෝගට් හෝ රාවල හෝ සිටින ක්ෂුද්‍රජීවීන් වර්ණ ගැන්වීම",
      en: "Simple staining with methylene blue", mins: 25, c1: "#e4ecfa", c2: "#9fb8ea"
    },
    {
      id: "disinf_b38", file: ["px-chem2.js", "px-bio.js", "px-bio4.js", "px-bio6.js", "px-bio8.js", "px-bio11.js", "px-bio17.js"], subject: "biology", subj: "ජීව විද්‍යාව", no: "පරීක්ෂණ අංක 38",
      title: "ක්ෂුද්‍ර ජීවී ගහන පාලනය සඳහා මද්‍යසාර සහ අනෙකුත් විෂබීජනාශක භාවිතය",
      en: "Alcohol and other disinfectants", mins: 20, c1: "#e2f3f1", c2: "#9cd0c9"
    }
  ];
  const defs = {};            // registered practicals (from their files)
  const PX = window.PX = { ver, store, esc, register(d) { defs[d.id] = d; } };

  /* ============================================================
     Practicals page
     ============================================================ */
  let filter = "all", query = "";
  // everyday spellings and names, so searching for them still finds the handbook title
  const ALSO = { food_b1: "ආහාර පරීක්ෂා බෙනඩික්ට් අයඩින් බයියුරෙට් සුඩාන්", scope_b2: "අන්වීක්ෂය microscope", amylase_b5: "ඇමයිලේස් එන්සයිම", audus_b6: "ඕඩස් ප්‍රභාසංස්ලේෂණය", resp_b8: "ශ්වසනමානය", rhoeo_b20: "විශූනතාව", waterpot_b21: "අර්තාපල්", potometer_b22: "ගැනොංග් පානමානය", em_b3: "ඉලෙක්ට්‍රෝන අන්වීක්ෂය සෛලය electron microscope organelles", divide_b4: "සෛල විභාජනය අනූනනය ඌනනය mitosis meiosis", leaf_b7: "පත්‍ර හරස්කඩ C3 C4 leaf", cyano_b9: "බැක්ටීරියා නොස්ටොක් ඇනබීනා nostoc anabaena", emcyano_b10: "ඉලෙක්ට්‍රෝන අන්වීක්ෂය බැක්ටීරියා", tissue_b16: "ශාක පටක මෘදුස්තර ශෛලම ප්ලෝයම plant tissue", primary_b17: "මුල කඳ හරස්කඩ root stem", wood_b18: "ද්විතීයික වර්ධනය දැව වාර්ෂික වලලු wood rings", stoma_b19: "පූටිකා වාසිදුරු අන්වීක්ෂය", animal_b23: "සත්ත්ව පටක අන්වීක්ෂය රුධිරය පේශි අස්ථි blood muscle bone", digest_b24: "ආහාර ජීරණ පද්ධතිය ආමාශය අක්මාව stomach liver", circ_b25: "හෘදය හදවත රුධිර සංසරණය heart", breath_b26: "ශ්වසන පද්ධතිය පෙනහළු lungs", excr_b27: "වකුගඩුව බහිස්ස්‍රාවය kidney nephron", nerve_b28: "මොළය ස්නායු පද්ධතිය brain", protist_b11: "ඇල්ගී ප්‍රොටිස්ටා පැරමීසියම් ඇමීබා algae protista", plants_b12: "මාර්කන්ෂියා පාසි මීවන සයිකස් පයිනස් moss fern cycas pinus marchantia pogonatum nephrolepis selaginella gnetum hibiscus", fungi_b13: "දිලීර හතු පුස් fungi mushroom mucor aspergillus allomyces agaricus", inverts_b14: "හයිඩ්‍රා ගැඩවිලා ගොළුබෙල්ලා තාරකා මාළුවා කැරපොත්තා ද්විභේදී සුචිය hydra planaria ascaris earthworm snail starfish key", verts_b15: "පෘෂ්ඨවංශීන් මෝරා මාළු ගෙම්බා කටුස්සා කපුටා හාවා shark tuna toad lizard crow rabbit vertebrates", sense_b29: "ප්‍රතිග්‍රාහක සම දිව රස skin taste smell receptors", eyeear_b30: "ඇස කන අක්ෂිය eye ear retina cochlea", male_b31: "වෘෂණ ශුක්‍රාණු testis sperm", female_b32: "ඩිම්බකෝෂය ගර්භාෂය ovary uterus follicle", skull_b33: "හිස්කබල කොඳු ඇට පෙළ අස්ථි skull vertebra spine", limb_b34: "අත් පා අස්ථි සන්ධි arm leg bones skeleton", steril_b35: "විෂබීජහරණය ඔටෝක්ලේව් autoclave oven sterilisation", culture_b36: "ඒගාර් තැටි බැක්ටීරියා යීස්ට් agar plate colony", stain_b37: "මෙතිලීන් බ්ලූ බැක්ටීරියා යීස්ට් methylene blue smear", disinf_b38: "විෂබීජනාශක ලයිසෝල් ෆීනෝල් lysol phenol chlorine", vern1: "වර්නියර් කැලිපරය", tmic4: "චලිත අන්වීක්ෂය", pend10: "සරල ලෝලකය", sono12: "සොනෝමීටරය", sono13: "සොනෝමීටරය", depth16: "චලිත අන්වීක්ෂය", searle30: "සර්ල් ක්‍රමය", cell31: "ශුෂ්ක කෝෂය", slide40: "අන්වීක්ෂ කදාව", jaeger42: "යේගර් ක්‍රමය", flame10: "දැල්ල පරීක්ෂාව", tit36: "Na2CO3 HCl ෆිනොල්ප්තලීන්" };
  const numOf = p => (p.no.match(/[\d.]+/) || [""])[0];          // "පරීක්ෂණ අංක 21.1" -> "21.1"
  /** Search: a number finds the practical with that NIE number (24, 21.1; "2" shows 20–29), words search the titles. */
  function matches(p) {
    const q = query.trim().toLowerCase().replace(/^(no\.?|#|අංක)\s*/, "");
    if (!q) return true;
    if (/^\d+(\.\d*)?$/.test(q)) return numOf(p).startsWith(q);
    return (p.title + " " + (ALSO[p.id] || "") + " " + p.en + " " + p.subj).toLowerCase().includes(q);
  }
  function cardsHtml() {
    const res = store.get("px-results", {});
    const shown = LIST.filter(p => (filter === "all" || p.subject === filter) && matches(p));
    if (!shown.length) return '<p class="px-none">“' + esc(query.trim()) + '” ට ගැළපෙන ප්‍රායෝගිකයක් නැත. පරීක්ෂණ අංකය (උදා. 24 හෝ 21.1) හෝ නමේ කොටසක් ටයිප් කරන්න.</p>';
    return shown.map(p => {
      const rows = (res[p.id] || []).length;
      return '<button type="button" class="px-card" data-open="' + p.id + '" style="--px-c1:' + p.c1 + '">' +
        '<div class="px-art"><img src="px-thumbs/' + p.id + ".webp" + q(ver) + '" alt="" width="720" height="400" loading="lazy" decoding="async"><span class="px-sub">' + p.subj + '</span><span class="px-3d">3D</span></div>' +
        '<div class="px-cbody"><span class="px-no">' + p.no + '</span><b>' + esc(p.title) + '</b><span class="px-en">' + esc(p.en) + '</span>' +
        '<div class="px-foot"><span>' + (rows ? '<span class="px-done">✓ පාඨාංක ' + rows + 'ක්</span>' : "මිනිත්තු " + p.mins + " පමණ") + '</span>' +
        '<span class="px-go">' + (rows ? "නැවත විවෘත කරන්න" : "ආරම්භ කරන්න") + '<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></span></div></div></button>';
    }).join("");
  }
  function renderHome() {
    const root = $("#pxHome"); if (!root) return;
    root.innerHTML =
      '<div class="px-hero"><small>අ.පො.ස. (උසස් පෙළ) ප්‍රායෝගික</small><h2>Practicals</h2>' +
      '<p>ජාතික අධ්‍යාපන ආයතනයේ ප්‍රායෝගික අත්පොතට අනුව සකස් කළ ත්‍රිමාණ (3D) පරීක්ෂණාගාරය. උපකරණ හසුරුවමින්, පාඨාංක ගනිමින් පියවරෙන් පියවර පරීක්ෂණය කරන්න.</p></div>' +
      '<div class="px-filter" role="group" aria-label="විෂයය">' +
      [["all", "සියල්ල"], ["physics", "භෞතික විද්‍යාව"], ["chemistry", "රසායන විද්‍යාව"], ["biology", "ජීව විද්‍යාව"]].map(f => '<button type="button" data-f="' + f[0] + '" aria-pressed="' + (filter === f[0]) + '">' + f[1] + "</button>").join("") + "</div>" +
      '<label class="px-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><input type="search" id="pxQ" inputmode="search" enterkeyhint="search" autocomplete="off" placeholder="පරීක්ෂණ අංකයෙන් සොයන්න (උදා. 24)" aria-label="පරීක්ෂණ අංකයෙන් හෝ නමෙන් සොයන්න" value="' + esc(query) + '"></label>' +
      '<div class="px-grid" id="pxGrid">' + cardsHtml() + "</div>" +
      '<p class="px-soon">භෞතික විද්‍යා සහ රසායන විද්‍යා ප්‍රායෝගික අත්පොත් දෙකේම සියලු පරීක්ෂණ 88 මෙහි ඇත. ජීව විද්‍යාව පරීක්ෂණ 23ක් ද ඇත; ඉතිරි ඒවා ඉක්මනින් එකතු වේ.</p>';
  }
  document.addEventListener("input", e => {
    if (e.target.id !== "pxQ") return;
    query = e.target.value;
    const g = $("#pxGrid"); if (g) g.innerHTML = cardsHtml();      // only the cards change, so typing keeps going
  });
  document.addEventListener("keydown", e => {
    if (e.target.id !== "pxQ" || e.key !== "Enter") return;
    const first = $("#pxGrid [data-open]");
    if (first && document.querySelectorAll("#pxGrid [data-open]").length === 1) { e.target.blur(); open(first.dataset.open); }   // one match: open it
  });
  document.addEventListener("click", e => {
    const f = e.target.closest && e.target.closest("#pxHome [data-f]");
    if (f) { filter = f.dataset.f; renderHome(); return; }
    const o = e.target.closest && e.target.closest("#pxHome [data-open]");
    if (o) open(o.dataset.open);
  });

  /* ============================================================
     Loading three.js and a practical's file (once, on first use)
     ============================================================ */
  const loaded = {};
  function script(src) {
    if (!loaded[src]) loaded[src] = new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = src + q(ver); s.async = true;
      s.onload = () => res(); s.onerror = () => { delete loaded[src]; rej(new Error("Could not load " + src)); };
      document.head.appendChild(s);
    });
    return loaded[src];
  }
  const three = () => window.THREE ? Promise.resolve() : script("lib/three.min.js");

  /* ============================================================
     The lab overlay
     ============================================================ */
  let lab = null, cur = null, stage = null, sim = null, view = "lab", openToken = 0;
  function buildLab() {
    lab = document.createElement("div");
    lab.className = "px-lab"; lab.hidden = true;
    lab.setAttribute("role", "dialog"); lab.setAttribute("aria-modal", "true");
    lab.innerHTML =
      '<header class="px-top"><button type="button" class="px-x" aria-label="ආපසු"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>' +
      '<div class="px-tt"><small id="pxSub"></small><b id="pxTitle"></b></div>' +
      '<div class="px-seg" role="group"><button type="button" data-v="lab" aria-pressed="true">පරීක්ෂණය</button><button type="button" data-v="guide" aria-pressed="false">මාර්ගෝපදේශය</button></div></header>' +
      '<div class="px-body"><div class="px-stage" id="pxStage"><div class="px-labels"></div>' +
      '<div class="px-hud"><div class="px-views" id="pxViews"></div><div class="px-meter" id="pxMeter" hidden></div></div>' +
      '<div class="px-watch" id="pxWatch" hidden></div><div class="px-hint off" id="pxHint"></div>' +
      '<div class="px-load" id="pxLoad"><div><div class="px-spin"></div>ත්‍රිමාණ පරීක්ෂණාගාරය සූදානම් වෙමින්...</div></div></div>' +
      '<button type="button" class="px-grip" id="pxGrip" aria-expanded="true"><i></i><span>ත්‍රිමාණ දසුන සඟවන්න</span></button>' +
      '<aside class="px-side"><div class="px-pane" data-pane="lab" id="pxPane"></div><div class="px-pane" data-pane="guide" id="pxGuide" hidden></div></aside></div>';
    document.body.appendChild(lab);
    $(".px-x", lab).addEventListener("click", () => close());
    lab.querySelector(".px-seg").addEventListener("click", e => { const b = e.target.closest("[data-v]"); if (b) setView(b.dataset.v); });
    // the handle under the 3D view: tap, or swipe up / down, to hide or show it (phones)
    const grip = $("#pxGrip", lab);
    let gy = null, moved = false;
    grip.addEventListener("pointerdown", e => { gy = e.clientY; moved = false; grip.setPointerCapture && grip.setPointerCapture(e.pointerId); });
    grip.addEventListener("pointermove", e => {
      if (gy == null) return;
      const dy = e.clientY - gy;
      if (Math.abs(dy) > 24) { moved = true; setMini(dy < 0); gy = null; }
    });
    grip.addEventListener("pointerup", () => { if (gy != null && !moved) setMini(!lab.classList.contains("px-mini")); gy = null; });
    grip.addEventListener("pointercancel", () => { gy = null; });
    document.addEventListener("keydown", e => { if (e.key === "Escape" && cur) close(); });
  }
  const phone = () => matchMedia("(max-width: 899px)").matches;
  /** Hide (slide up) or show the 3D view; on phones the guide gets the whole screen. */
  function setMini(on) {
    if (!lab) return;
    lab.classList.toggle("px-mini", !!on);
    const g = $("#pxGrip", lab);
    g.setAttribute("aria-expanded", String(!on));
    $("span", g).textContent = on ? "ත්‍රිමාණ දසුන පෙන්වන්න" : "ත්‍රිමාණ දසුන සඟවන්න";
    if (stage) setTimeout(() => stage && stage.invalidate(), 400);
  }
  function setView(v) {
    view = v;
    if (phone()) setMini(v === "guide");
    lab.querySelectorAll(".px-seg [data-v]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.v === v)));
    $("#pxPane").hidden = v !== "lab"; $("#pxGuide").hidden = v !== "guide";
    $(".px-side", lab).scrollTop = 0;
  }

  async function open(id) {
    const meta = LIST.find(p => p.id === id); if (!meta) return;
    if (!lab) buildLab();
    // switching straight from another lab: free the old one first
    try { sim && sim.dispose && sim.dispose(); } catch (e) {}
    sim = null;
    if (stage) { stage.dispose(); stage = null; }
    const token = ++openToken;
    cur = meta;
    $("#pxSub").textContent = meta.subj + " · " + meta.no;
    $("#pxTitle").textContent = meta.title;
    $("#pxPane").innerHTML = ""; $("#pxGuide").innerHTML = ""; $("#pxViews").innerHTML = "";
    $("#pxMeter").hidden = true; $("#pxWatch").hidden = true; $("#pxHint").className = "px-hint off";
    const load = $("#pxLoad"); load.classList.remove("off");
    load.innerHTML = '<div><div class="px-spin"></div>ත්‍රිමාණ පරීක්ෂණාගාරය සූදානම් වෙමින්...</div>';
    setMini(false);
    setView("lab");
    lab.hidden = false;
    document.documentElement.classList.add("px-open");
    clearTimeout(open.full); open.full = setTimeout(() => { if (cur) document.documentElement.classList.add("px-full"); }, 450);
    requestAnimationFrame(() => requestAnimationFrame(() => lab.classList.add("on")));
    if (!window.MorrowNative) { try { history.pushState({ px: id }, ""); } catch (e) {} }
    try {
      // a practical may need shared files too: load them in order, so each file's helpers exist before the next one runs
      await Promise.all([three(), script("px-look.js"), [].concat(meta.file).reduce((p, f) => p.then(() => script(f)), Promise.resolve())]);
      if (token !== openToken) return;
      const def = defs[id];
      $("#pxGuide").innerHTML = '<div class="px-guide">' + def.guide() + "</div>";
      if (def.afterGuide) def.afterGuide($("#pxGuide"));
      await new Promise(r => setTimeout(r, 60));             // let the slide-in finish before heavy work
      if (token !== openToken) return;
      stage = new Stage($("#pxStage"));
      sim = def.build(makeCtx(def));
      if (PX.look) { try { PX.look(stage, def); } catch (e) { console.error(e); } }
      load.classList.add("off");
    } catch (err) {
      console.error(err);
      if (token !== openToken) return;
      load.classList.remove("off");
      const noGL = /WebGL/i.test(String(err && err.message));
      load.innerHTML = '<div>' + (noGL ? "මෙම උපාංගයේ ත්‍රිමාණ (WebGL) සහාය නොමැත." : "පරීක්ෂණාගාරය පූරණය කළ නොහැකි විය. අන්තර්ජාල සම්බන්ධතාව පරීක්ෂා කරන්න.") +
        '<br><button type="button" class="px-btn sm" style="margin-top:10px" id="pxRetry">' + (noGL ? "මාර්ගෝපදේශය කියවන්න" : "නැවත උත්සාහ කරන්න") + "</button></div>";
      $("#pxRetry").onclick = () => noGL ? setView("guide") : open(id);
    }
  }

  function close(fromHistory) {
    if (!cur) return;
    openToken++;
    cur = null;
    try { sim && sim.dispose && sim.dispose(); } catch (e) {}
    sim = null;
    if (stage) { stage.dispose(); stage = null; }
    lab.classList.remove("on");
    clearTimeout(open.full); document.documentElement.classList.remove("px-open", "px-full");
    setTimeout(() => { if (!cur) { lab.hidden = true; $("#pxPane").innerHTML = ""; } }, 320);
    renderHome(); document.dispatchEvent(new Event("px-close"));
    if (!fromHistory && !window.MorrowNative && history.state && history.state.px) { try { history.back(); } catch (e) {} }
  }
  addEventListener("popstate", () => { if (cur) close(true); });
  /** Android back button (native-bridge.js asks first). */
  PX.back = () => { if (!cur) return false; if (view === "guide") { setView("lab"); return true; } close(); return true; };
  PX.isOpen = () => !!cur;
  PX.open = open;                                            // the lab building in the friends tree opens practicals from its benches
  PX.stage = () => stage;
  PX.list = LIST;                                            // px-look.js writes the practical's name on the chalkboard

  /* ---------- what a practical gets to work with ---------- */
  function makeCtx(def) {
    const pane = $("#pxPane"), meter = $("#pxMeter"), watch = $("#pxWatch"), hint = $("#pxHint"), views = $("#pxViews");
    let hintT = 0;
    const ctx = {
      THREE: window.THREE, stage, pane, def,
      dark: () => document.documentElement.dataset.theme === "dark",
      toast: (m, ms) => (window.Lumen && window.Lumen.toast ? window.Lumen.toast(m, ms) : null),
      results: {
        all() { return store.get("px-results", {})[def.id] || []; },
        add(row) { const r = store.get("px-results", {}); (r[def.id] = r[def.id] || []).push(row); store.set("px-results", r); return r[def.id]; },
        clear() { const r = store.get("px-results", {}); delete r[def.id]; store.set("px-results", r); }
      },
      meter(html) { meter.hidden = !html; if (html) meter.innerHTML = html; },
      watch(html) { watch.hidden = !html; if (html) watch.innerHTML = html; },
      hint(text, ms) {
        clearTimeout(hintT);
        if (!text) { hint.classList.add("off"); return; }
        hint.textContent = text; hint.classList.remove("off");
        if (ms !== 0) hintT = setTimeout(() => hint.classList.add("off"), ms || 3500);
      },
      /** View buttons over the 3D scene: [[key, label]], onPick(key). */
      views(list, active, onPick) {
        views.innerHTML = list.map(v => '<button type="button" data-k="' + v[0] + '" aria-pressed="' + (v[0] === active) + '"' + (v[2] ? " disabled" : "") + ">" + v[1] + "</button>").join("");
        views.onclick = e => { const b = e.target.closest("[data-k]"); if (!b || b.disabled) return; ctx.setViewBtn(b.dataset.k); onPick(b.dataset.k); };
      },
      setViewBtn(k) { views.querySelectorAll("[data-k]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.k === k))); },
      enableView(k, on) { const b = views.querySelector('[data-k="' + k + '"]'); if (b) b.disabled = !on; },
      scrollPane() { const s = $(".px-side", lab); if (s && s.scrollTop > 0) s.scrollTo({ top: 0, behavior: "smooth" }); }
    };
    return ctx;
  }

  /* ============================================================
     Stage: renderer, camera, orbit controls, labels and an on-demand render loop
     (draws only while something moves, so phones stay cool and smooth)
     ============================================================ */
  function Stage(host) {
    const T = window.THREE;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let renderer;
    try { renderer = new T.WebGLRenderer({ antialias: dpr < 2 || (navigator.deviceMemory || 4) >= 4, alpha: true, powerPreference: "high-performance" }); }
    catch (e) { throw new Error("WebGL unavailable"); }
    if (!renderer.getContext()) throw new Error("WebGL unavailable");
    renderer.setPixelRatio(dpr);
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    renderer.localClippingEnabled = true;
    renderer.setClearColor(0x000000, 0);
    host.insertBefore(renderer.domElement, host.firstChild);
    const canvas = renderer.domElement;
    canvas.setAttribute("aria-label", "ත්‍රිමාණ පරීක්ෂණාගාරය");

    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(38, 1, 0.1, 600);
    // soft studio light: an environment map for reflections, plus a key light
    const pmrem = new T.PMREMGenerator(renderer);
    const env = new T.Scene();
    const room = new T.Mesh(new T.BoxGeometry(60, 30, 60), new T.MeshBasicMaterial({ color: 0x8a909c, side: T.BackSide }));
    room.position.y = 10; env.add(room);
    [[0, 24, 0, 30, 1, 30, 4.2], [-28, 10, 0, 1, 14, 30, 2.4], [28, 12, 10, 1, 10, 18, 1.6], [0, 8, -28, 26, 10, 1, 1.4]].forEach(p => {
      const m = new T.Mesh(new T.BoxGeometry(p[3], p[4], p[5]), new T.MeshBasicMaterial({ color: new T.Color(1, 1, 1).multiplyScalar(p[6]) }));
      m.position.set(p[0], p[1], p[2]); env.add(m);
    });
    const envTex = pmrem.fromScene(env, 0.02).texture;
    scene.environment = envTex;
    env.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    pmrem.dispose();
    const key = new T.DirectionalLight(0xffffff, 1.1); key.position.set(-14, 30, 18); scene.add(key);
    scene.add(new T.HemisphereLight(0xffffff, 0x8a8f99, 0.55));

    const labelsEl = host.querySelector(".px-labels");
    const labels = [];
    const tickers = new Set();
    let needs = true, raf = 0, last = 0, alive = true, W = 1, H = 1, dirty = true, busy = false;

    // ---- orbit (one finger turns, two fingers zoom and pan, wheel zooms) ----
    const orbit = {
      enabled: true, target: new T.Vector3(), theta: 0.6, phi: 0.95, dist: 40,
      minDist: 8, maxDist: 120, minPhi: 0.12, maxPhi: 1.45, panLimit: 30,
      apply() {
        this.phi = Math.min(this.maxPhi, Math.max(this.minPhi, this.phi));
        this.dist = Math.min(this.maxDist, Math.max(this.minDist, this.dist));
        const s = Math.sin(this.phi);
        camera.position.set(this.target.x + this.dist * s * Math.sin(this.theta), this.target.y + this.dist * Math.cos(this.phi), this.target.z + this.dist * s * Math.cos(this.theta));
        camera.up.set(0, 1, 0);
        camera.lookAt(this.target); const near = Math.max(0.1, Math.min(2, this.dist * 0.02)); if (Math.abs(near - camera.near) > near * 0.1) { camera.near = near; camera.updateProjectionMatrix(); }      // finer depth, so surfaces close together do not fight on phones
      }
    };

    const st = {
      THREE: T, renderer, scene, camera, orbit, canvas, host,
      onTap: null,          // (ndc, event) => void
      onGrab: null,         // (ndc) => {move(ndc), up()} | null : lets a practical drag an object
      invalidate() { needs = true; dirty = true; schedule(); },
      /** Only the camera moved: nothing in the lab changed, so shadows and shapes need no new work. */
      turn() { needs = true; schedule(); },
      tick(fn) { tickers.add(fn); schedule(); return () => tickers.delete(fn); },
      /** Animate a value 0..1 over ms with easing; step(k) each frame; resolves at the end. */
      tween(ms, step, ease) {
        ease = ease || (k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
        return new Promise(res => {
          let t = 0;
          const fn = dt => { t += dt; const k = Math.min(1, t / ms); step(ease(k)); if (k >= 1) { tickers.delete(fn); res(); } };
          tickers.add(fn); schedule();
        });
      },
      /** Glide the orbit camera to a view. */
      fly(to, ms) {
        glide.stop();
        const o = orbit, from = { theta: o.theta, phi: o.phi, dist: o.dist, t: o.target.clone() };
        let dTheta = (to.theta == null ? o.theta : to.theta) - from.theta;
        dTheta = Math.atan2(Math.sin(dTheta), Math.cos(dTheta));
        const tt = to.target ? new T.Vector3().copy(to.target) : from.t.clone();
        return st.tween(ms == null ? 900 : ms, k => {
          o.theta = from.theta + dTheta * k;
          o.phi = from.phi + ((to.phi == null ? from.phi : to.phi) - from.phi) * k;
          o.dist = from.dist + ((to.dist == null ? from.dist : to.dist) - from.dist) * k;
          o.target.lerpVectors(from.t, tt, k);
          if (o.enabled) o.apply();
        });
      },
      label(text, pos, cls) {
        const el = document.createElement("div");
        el.className = "px-lbl" + (cls ? " " + cls : ""); el.innerHTML = text;
        labelsEl.appendChild(el);
        const l = { el, pos: pos.clone ? pos.clone() : new T.Vector3(pos[0], pos[1], pos[2]), show: true };
        l.set = (p) => { l.pos.copy(p); st.invalidate(); return l; };
        l.text = t => { el.innerHTML = t; l.hw = null; return l; };
        l.visible = v => { l.show = v; el.hidden = !v; st.invalidate(); return l; };
        l.remove = () => { el.remove(); const i = labels.indexOf(l); if (i >= 0) labels.splice(i, 1); };
        labels.push(l); st.invalidate();
        return l;
      },
      clearLabels() { labels.splice(0).forEach(l => l.el.remove()); },
      /** Narrow or widen the lens (1 = normal), e.g. for a close eye-level view. */
      setZoom(z) { st.zoom = z; resize(); },
      /** Cap the sharpness (px-look.js lowers it on phones that cannot keep up). */
      setDpr(max) { const d = Math.min(window.devicePixelRatio || 1, max); if (d !== dpr) { dpr = d; renderer.setPixelRatio(d); resize(); } },
      ndc(e) { const r = canvas.getBoundingClientRect(); return new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); },
      ray(ndc) { const rc = new T.Raycaster(); rc.setFromCamera(ndc, camera); return rc; },
      /** Where a screen point hits the horizontal plane y = h. */
      onPlane(ndc, h) { const r = st.ray(ndc).ray; const t = (h - r.origin.y) / r.direction.y; return t > 0 ? r.origin.clone().addScaledVector(r.direction, t) : null; },
      dispose
    };

    function schedule() { if (!raf && alive && !document.hidden) raf = requestAnimationFrame(frame); }
    function frame(now) {
      raf = 0;
      const dt = last ? Math.min(64, now - last) : 16; last = now;
      busy = glide.step(dt);
      const work = tickers.size > 0; tickers.forEach(f => { try { f(dt); } catch (e) { console.error(e); tickers.delete(f); } });
      const changed = dirty || work; dirty = false;
      if (st.onFrame) st.onFrame(dt, tickers.size > 0, changed);
      if (st.before) st.before(renderer, scene, camera);
      renderer.render(scene, camera);
      if (placeLabels(dt)) busy = true;
      needs = false;
      if (tickers.size || busy) schedule(); else last = 0;
    }
    const v3 = new T.Vector3();
    let lblN = -1;
    /* A label that would cover another steps out of its way. It keeps the side it chose until there is clearly room again,
       and slides there, so labels do not hop back and forth while the lab turns. Returns true while one is still sliding. */
    function placeLabels(dt) {
      lblN++; const taken = [], ease = 1 - Math.exp(-(dt || 16) / 70); let sliding = false;
      for (const l of labels) {
        if (!l.show) continue;
        v3.copy(l.pos).project(camera);
        const off = v3.z > 1 || v3.x < -1.2 || v3.x > 1.2 || v3.y < -1.2 || v3.y > 1.2;
        l.el.style.opacity = off ? "0" : "";
        if (off) { l.off = null; continue; }
        // keep the whole tag on screen: a label near the edge slides in instead of being cut off
        if (!l.hw || (lblN % 10 === 0 && l.hw.t !== l.el.innerHTML)) l.hw = { t: l.el.innerHTML, w: l.el.offsetWidth / 2 + 4, h: l.el.offsetHeight / 2 + 4 };
        const x = Math.min(Math.max((v3.x + 1) / 2 * W, l.hw.w), W - l.hw.w);
        const y0 = Math.min(Math.max((1 - v3.y) / 2 * H, l.hw.h), H - l.hw.h), hw = l.hw.w - 3, hh = l.hw.h - 3;
        const free = (y, m) => y >= hh && y <= H - hh && !taken.some(b => Math.abs(b.x - x) < b.hw + hw + m && Math.abs(b.y - y) < b.hh + hh + m);
        let to = 0;
        if (!free(y0, l.side ? 9 : 0)) {
          const at = s => { let y = y0; for (let i = 0; i < 6; i++) { const hit = taken.find(b => Math.abs(b.x - x) < b.hw + hw + 1 && Math.abs(b.y - y) < b.hh + hh + 1); if (!hit) return y; y = hit.y + s * (hit.hh + hh + 2); } return y; };
          const a = at(l.side || -1), fits = v => v >= hh && v <= H - hh;
          if (fits(a)) { to = a - y0; l.side = l.side || -1; } else { const s = -(l.side || -1), b = at(s); if (fits(b)) { to = b - y0; l.side = s; } else to = a - y0; }
          if (Math.abs(to) < .5) to = 0;
        } else l.side = 0;
        if (l.off == null) l.off = to; else { l.off += (to - l.off) * ease; if (Math.abs(to - l.off) < .4) l.off = to; else sliding = true; }
        const y = y0 + l.off;
        taken.push({ x, y: y0 + to, hw, hh });
        l.el.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px) translate(-50%,-50%)";
      }
      return sliding;
    }
    function resize() {
      const r = host.getBoundingClientRect();
      W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
      renderer.setSize(W, H, false);
      camera.aspect = W / H;
      // keep the subject framed on tall phone screens and wide desktops alike
      camera.fov = (W / H < 0.9 ? 48 : W / H > 1.6 ? 34 : 40) * (st.zoom || 1);
      camera.updateProjectionMatrix();
      st.invalidate();
    }
    const ro = new ResizeObserver(resize); ro.observe(host);
    const vis = () => { if (!document.hidden) { last = 0; st.invalidate(); } };
    document.addEventListener("visibilitychange", vis);
    canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); });
    canvas.addEventListener("webglcontextrestored", () => st.invalidate());

    // ---- pointer input ----
    const pts = new Map();
    /* The view keeps turning a little after the finger lets go, and the wheel zooms in one smooth movement. */
    const glide = {
      vx: 0, vy: 0, zoom: 0, t: 0,
      stop() { this.vx = this.vy = this.zoom = 0; },
      drag(dx, dy, now) { const d = Math.max(4, Math.min(60, now - this.t)); this.t = now; const k = Math.min(1, d / 40); this.vx += (dx / d - this.vx) * k; this.vy += (dy / d - this.vy) * k; },
      let(now) { if (now - this.t > 70 || Math.hypot(this.vx, this.vy) < .08 || matchMedia("(prefers-reduced-motion:reduce)").matches) this.vx = this.vy = 0; const m = Math.hypot(this.vx, this.vy); if (m > 2.2) { this.vx *= 2.2 / m; this.vy *= 2.2 / m; } },
      step(dt) {
        if (!orbit.enabled) { this.stop(); return false; }
        let on = false;
        if (!pts.size && (this.vx || this.vy)) { orbit.theta -= this.vx * dt * .0065; orbit.phi -= this.vy * dt * .0055; const f = Math.exp(-dt / 230); this.vx *= f; this.vy *= f; if (Math.hypot(this.vx, this.vy) < .012) this.vx = this.vy = 0; on = true; }
        if (this.zoom) { const z = Math.abs(this.zoom) < .002 ? this.zoom : this.zoom * (1 - Math.exp(-dt / 70)); orbit.dist *= Math.exp(z); this.zoom -= z; on = true; }
        if (on) orbit.apply(); return on;
      }
    };
    let grab = null, downAt = null, moved = 0, pinch = null, lastTap = 0;
    canvas.addEventListener("pointerdown", e => {
      canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); glide.stop(); glide.t = performance.now();
      if (pts.size === 1) {
        downAt = { x: e.clientX, y: e.clientY, t: performance.now() }; moved = 0;
        grab = st.onGrab ? st.onGrab(st.ndc(e), e) : null;
      } else if (pts.size === 2) {
        if (grab) { grab.up && grab.up(); grab = null; }
        const [a, b] = [...pts.values()];
        pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 };
      }
    });
    canvas.addEventListener("pointermove", e => {
      const p = pts.get(e.pointerId); if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.x = e.clientX; p.y = e.clientY;
      if (downAt) moved = Math.max(moved, Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y));
      if (grab) { grab.move(st.ndc(e), e); st.invalidate(); return; }
      if (!orbit.enabled) return;
      if (pts.size === 1) {
        orbit.theta -= dx * 0.0065; orbit.phi -= dy * 0.0055; orbit.apply(); glide.drag(dx, dy, performance.now()); st.turn();
      } else if (pts.size === 2 && pinch) {
        const [a, b] = [...pts.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
        if (pinch.d > 0) orbit.dist *= pinch.d / Math.max(1, d);
        panBy(cx - pinch.cx, cy - pinch.cy);
        pinch = { d, cx, cy }; orbit.apply(); glide.stop(); st.turn();
      }
    });
    const up = e => {
      if (!pts.has(e.pointerId)) return;
      pts.delete(e.pointerId);
      if (grab && pts.size === 0) { grab.up && grab.up(); grab = null; downAt = null; st.invalidate(); return; }
      if (pts.size === 0 && downAt && moved < 8 && performance.now() - downAt.t < 450 && e.type === "pointerup") {
        const now = performance.now();
        if (st.onTap) st.onTap(st.ndc(e), e, now - lastTap < 320);
        lastTap = now;
      }
      if (pts.size < 2) pinch = null;
      if (pts.size === 0) { downAt = null; if (e.type === "pointerup" && moved >= 8) glide.let(performance.now()); else glide.vx = glide.vy = 0; st.turn(); }
    };
    canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up);
    canvas.addEventListener("wheel", e => { if (!orbit.enabled) return; e.preventDefault(); glide.zoom = Math.max(-1.2, Math.min(1.2, glide.zoom + (e.deltaMode ? e.deltaY * 33 : e.deltaY) * 0.0012)); st.turn(); }, { passive: false });
    canvas.addEventListener("contextmenu", e => e.preventDefault());
    function panBy(dx, dy) {
      const s = orbit.dist * 0.0016;
      const right = new T.Vector3().setFromMatrixColumn(camera.matrix, 0);
      const fwd = new T.Vector3().subVectors(orbit.target, camera.position).setY(0).normalize();
      orbit.target.addScaledVector(right, -dx * s).addScaledVector(fwd, dy * s);
      const L = orbit.panLimit, c = st.panCenter || new T.Vector3();
      orbit.target.x = Math.min(c.x + L, Math.max(c.x - L, orbit.target.x));
      orbit.target.z = Math.min(c.z + L, Math.max(c.z - L, orbit.target.z));
    }

    function dispose() {
      alive = false;
      if (st.offLook) st.offLook();
      if (raf) cancelAnimationFrame(raf); raf = 0;
      tickers.clear();
      ro.disconnect();
      document.removeEventListener("visibilitychange", vis);
      st.clearLabels();
      scene.traverse(o => {
        if (o.geometry) o.geometry.dispose();
        const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach(mm => { for (const k in mm) { const v = mm[k]; if (v && v.isTexture) v.dispose(); } mm.dispose(); });
      });
      envTex.dispose();
      renderer.dispose();
      try { renderer.forceContextLoss(); } catch (e) {}
      canvas.remove();
    }

    orbit.apply();
    resize();
    return st;
  }

  /* ============================================================
     Shared 3D helpers for the practicals
     ============================================================ */
  PX.kit = function (T) {
    const canvasTex = (w, h, draw) => {
      const c = document.createElement("canvas"); c.width = w; c.height = h;
      draw(c.getContext("2d"), w, h);
      const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
      return t;
    };
    /** Makes a liquid easy to see on a white bench: real liquids look deeper at their edges (more liquid
        to look through), so the colour darkens and the body thickens towards the sides. Every liquid in
        every lab uses this, so they all read clearly without changing how the labs set their colours. */
    const liquidFx = m => {
      m.envMapIntensity = Math.min(m.envMapIntensity == null ? 1 : m.envMapIntensity, .55);   // less white shine
      if (m.roughness != null) m.roughness = Math.max(m.roughness, .22);
      m.onBeforeCompile = sh => {
        // part of the colour glows on its own, so the lab lights cannot dull it to grey
        sh.fragmentShader = sh.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * 0.42;");
        sh.fragmentShader = sh.fragmentShader.replace("#include <dithering_fragment>", `#include <dithering_fragment>
        {
          float rim = 1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition)));
          rim = rim * rim;
          float luma = dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114));
          gl_FragColor.rgb = max(mix(vec3(luma), gl_FragColor.rgb, 1.35), 0.0);   // the bright lab light washes colours out: win them back
          gl_FragColor.rgb *= mix(0.86, 0.48, rim);
          gl_FragColor.a = clamp(gl_FragColor.a * (1.45 + 1.1 * rim), 0.0, 1.0);
        }`);
      };
      m.customProgramCacheKey = () => "lumen-liquid";
      return m;
    };
    return {
      canvasTex,
      liquidFx,
      /** A liquid material (see liquidFx). */
      liquid(color, op) {
        return liquidFx(new T.MeshStandardMaterial({ color, transparent: true, opacity: op == null ? .5 : op, roughness: .22, metalness: 0, depthWrite: false, side: T.DoubleSide }));
      },
      /** A soft round shadow under an object (cheap, no shadow maps). */
      shadow(w, d, strength) {
        const tex = canvasTex(128, 128, (g, W) => {
          const r = g.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2);
          r.addColorStop(0, "rgba(0,0,0," + (strength || .35) + ")"); r.addColorStop(1, "rgba(0,0,0,0)");
          g.fillStyle = r; g.fillRect(0, 0, W, W);
        });
        const m = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
        m.rotation.x = -Math.PI / 2; m.renderOrder = 1;
        return m;
      },
      /** A flat pencil/ink line on the paper (thin ribbon, crisp on every screen). */
      ink(a, b, opt) {
        opt = opt || {};
        const w = opt.w || 0.045, y = opt.y || 0.02;
        const dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz);
        const g = new T.Group();
        const mat = new T.MeshBasicMaterial({ color: opt.color || 0x2b2f38, transparent: true, opacity: opt.opacity == null ? .9 : opt.opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
        const dash = opt.dash || 0, gap = opt.gap || dash * .7;
        const segs = [];
        if (!dash) segs.push([0, len]);
        else for (let s = 0; s < len; s += dash + gap) segs.push([s, Math.min(len, s + dash)]);
        for (const [s0, s1] of segs) {
          const m = new T.Mesh(new T.PlaneGeometry(1, w), mat);
          m.rotation.x = -Math.PI / 2;
          m.userData = { s0, s1 };
          g.add(m);
        }
        g.position.set(a.x, y, a.z);
        g.rotation.y = -Math.atan2(dz, dx);
        g.renderOrder = 3;
        g.userData.len = len;
        /** Draw it to a fraction k (0..1) of its length, for the pencil animation. */
        g.userData.progress = k => {
          const L = len * k;
          g.children.forEach(m => {
            const { s0, s1 } = m.userData;
            const e = Math.min(s1, L);
            m.visible = e > s0;
            if (m.visible) { m.scale.x = Math.max(1e-4, e - s0); m.position.x = (s0 + e) / 2; }
          });
        };
        g.userData.progress(1);
        return g;
      },
      dispose(o) {
        o.traverse(n => { if (n.geometry) n.geometry.dispose(); const m = n.material; if (m) (Array.isArray(m) ? m : [m]).forEach(mm => { if (mm.map) mm.map.dispose(); mm.dispose(); }); });
        if (o.parent) o.parent.remove(o);
      }
    };
  };

  /* ---------- small UI helpers the practicals share ---------- */
  PX.ui = {
    step(n, total, title, body, extra) {
      return '<div class="px-step"><div class="px-prog"><i style="width:' + Math.round(n / total * 100) + '%"></i></div>' +
        '<div class="px-step-h"><span class="px-step-n">' + n + "</span><b>" + title + "</b><small>" + n + " / " + total + "</small></div>" +
        (body ? "<p>" + body + "</p>" : "") + (extra || "") + "</div>";
    },
    fmt(x, d) { return Number.isFinite(x) ? x.toFixed(d) : "—"; },
    /** Least-squares straight line through [[x, y]]: {m, c}. */
    linfit(pts) {
      const n = pts.length; if (n < 2) return { m: 0, c: 0 };
      const mx = pts.reduce((a, p) => a + p[0], 0) / n, my = pts.reduce((a, p) => a + p[1], 0) / n;
      let sxy = 0, sxx = 0; pts.forEach(p => { sxy += (p[0] - mx) * (p[1] - my); sxx += (p[0] - mx) * (p[0] - mx); });
      const m = sxx ? sxy / sxx : 0; return { m, c: my - m * mx };
    },
    /**
     * A clean graph on a canvas: points, a best straight line (fit: "line") extended to the axes,
     * any sign of x and y (the axes cross at zero when zero is in range).
     * o = {series: [{pts, color, fit}], xLabel, yLabel, xRange: [a, b], yRange: [a, b], dx, dy}
     */
    plot(cv, o) {
      if (!cv) return;
      const g = cv.getContext("2d"), css = getComputedStyle(document.documentElement);
      const ink = css.getPropertyValue("--ink").trim() || "#14171f", muted = css.getPropertyValue("--muted").trim() || "#667085";
      const W = cv.width, H = cv.height, L = 86, R = 22, Tp = 22, B = 66;
      g.clearRect(0, 0, W, H);
      const all = o.series.flatMap(s => s.pts.concat(s.curve || []));
      if (!all.length) return;
      let [x0, x1] = o.xRange || [Math.min(0, ...all.map(p => p[0])), Math.max(0, ...all.map(p => p[0]))];
      let [y0, y1] = o.yRange || [Math.min(0, ...all.map(p => p[1])), Math.max(0, ...all.map(p => p[1]))];
      const padX = (x1 - x0) * .08 || 1, padY = (y1 - y0) * .1 || 1;
      if (!o.xRange) { x0 -= x0 < 0 ? padX : 0; x1 += padX; }
      if (!o.yRange) { y0 -= y0 < 0 ? padY : 0; y1 += padY; }
      const X = x => L + (x - x0) / (x1 - x0) * (W - L - R), Y = y => H - B - (y - y0) / (y1 - y0) * (H - Tp - B);
      const nice = span => { const r = span / 5, p = Math.pow(10, Math.floor(Math.log10(r))), f = r / p; return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * p; };
      const sx = o.dx || nice(x1 - x0), sy = o.dy || nice(y1 - y0);
      const dec = v => { const s = String(+v.toPrecision(6)); const i = s.indexOf("."); return i < 0 ? 0 : Math.min(4, s.length - i - 1); };
      g.font = "600 18px system-ui, sans-serif"; g.lineWidth = 1.2;
      for (let v = Math.ceil(y0 / sy) * sy; v <= y1 + 1e-9; v += sy) { g.strokeStyle = muted; g.globalAlpha = .22; g.beginPath(); g.moveTo(L, Y(v)); g.lineTo(W - R, Y(v)); g.stroke(); g.globalAlpha = 1; g.fillStyle = muted; g.textAlign = "right"; g.textBaseline = "middle"; g.fillText(v.toFixed(dec(sy)), L - 8, Y(v)); }
      for (let v = Math.ceil(x0 / sx) * sx; v <= x1 + 1e-9; v += sx) { g.strokeStyle = muted; g.globalAlpha = .22; g.beginPath(); g.moveTo(X(v), Tp); g.lineTo(X(v), H - B); g.stroke(); g.globalAlpha = 1; g.fillStyle = muted; g.textAlign = "center"; g.textBaseline = "top"; g.fillText(v.toFixed(dec(sx)), X(v), H - B + 8); }
      // axes through zero where zero is in range
      g.strokeStyle = ink; g.lineWidth = 2;
      const ax = x0 <= 0 && x1 >= 0 ? X(0) : L, ay = y0 <= 0 && y1 >= 0 ? Y(0) : H - B;
      g.beginPath(); g.moveTo(ax, Tp); g.lineTo(ax, H - B); g.moveTo(L, ay); g.lineTo(W - R, ay); g.stroke();
      g.fillStyle = ink; g.font = "700 19px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "alphabetic";
      g.fillText(o.xLabel || "", (L + W - R) / 2, H - 16);
      g.save(); g.translate(22, (Tp + H - B) / 2); g.rotate(-Math.PI / 2); g.fillText(o.yLabel || "", 0, 0); g.restore();
      o.series.forEach(s => {
        if (s.fit === "line" && s.pts.length >= 2) {
          const f = PX.ui.linfit(s.pts);
          g.save(); g.beginPath(); g.rect(L, Tp, W - L - R, H - Tp - B); g.clip();
          g.strokeStyle = s.color; g.lineWidth = 3; g.setLineDash([10, 8]);
          g.beginPath(); g.moveTo(X(x0), Y(f.m * x0 + f.c)); g.lineTo(X(x1), Y(f.m * x1 + f.c)); g.stroke(); g.setLineDash([]); g.restore();
        }
        g.fillStyle = s.color; s.pts.forEach(p => { g.beginPath(); g.arc(X(p[0]), Y(p[1]), 7, 0, Math.PI * 2); g.fill(); });
        if (s.curve) { g.strokeStyle = s.color; g.lineWidth = 3; g.beginPath(); s.curve.forEach((p, i) => i ? g.lineTo(X(p[0]), Y(p[1])) : g.moveTo(X(p[0]), Y(p[1]))); g.stroke(); }
      });
    }
  };

  /* ============================================================
     Hooks into the page
     ============================================================ */
  function boot() {
    renderHome();
    // render the cards whenever the Practicals tab is shown
    new MutationObserver(() => { if (document.documentElement.dataset.tab === "practicals") renderHome(); else if (cur) close(); })
      .observe(document.documentElement, { attributes: true, attributeFilter: ["data-tab"] });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
