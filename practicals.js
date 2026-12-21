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
      title: "වර්ණාවලිමානය භාවිතයෙන් ප්‍රිස්මයක අවම අපගමන කෝණය සහ ප්‍රිස්මය තනා ඇති ද්‍රව්‍යයේ වර්තන අංකය සෙවීම",
      en: "Minimum deviation and refractive index with the spectrometer", mins: 12, c1: "#fff1d6", c2: "#ffd99a"
    },
    {
      id: "lens211", file: "px-lens.js", subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 21.1",
      title: "උත්තල කාචයක ප්‍රතිබිම්බවල පිහිටුම් සමපාත ක්‍රමයෙන් ලබා ගැනීම සහ එමඟින් කාචයේ නාභීය දුර සෙවීම",
      en: "Convex lens: images by no-parallax and the focal length", mins: 15, c1: "#e3f6ff", c2: "#b8e4fb"
    },
    {
      id: "lens212", file: "px-lens.js", subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 21.2",
      title: "අවතල කාචයක ප්‍රතිබිම්බවල පිහිටුම් සමපාත ක්‍රමයෙන් ලබා ගැනීම සහ එමඟින් කාචයේ නාභීය දුර සෙවීම",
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
      title: "නියත පරිමාවේ දී වායුවක පීඩනය හා නිරපේක්ෂ උෂ්ණත්වය අතර සම්බන්ධතාව සත්‍යාපනය කිරීම",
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
      title: "මිශ්‍රණ ක්‍රමයෙන් අයිස්වල ද්‍රවාංකයේ විශිෂ්ට ගුප්ත තාපය සෙවීම",
      en: "Specific latent heat of fusion of ice by the method of mixtures", mins: 15, c1: "#e9fbff", c2: "#bdeef8"
    },
    {
      id: "steam28", file: ["px-heat.js", "px-heat2.js"], subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 28",
      title: "මිශ්‍රණ ක්‍රමයෙන් ජලයේ වාෂ්පීකරණයේ විශිෂ්ට ගුප්ත තාපය සෙවීම",
      en: "Specific latent heat of vaporization of water by the method of mixtures", mins: 15, c1: "#f1f5fb", c2: "#cfdcef"
    },
    {
      id: "dew29", file: ["px-heat.js", "px-heat2.js"], subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 29",
      title: "ඔප දැමූ කැලරිමීටරයක් භාවිතයෙන් වාතයේ සාපේක්ෂ ආර්ද්‍රතාව සෙවීම",
      en: "Relative humidity of air with a polished calorimeter", mins: 12, c1: "#eef7f6", c2: "#c4e6e1"
    },
    {
      id: "searle30", file: ["px-heat.js", "px-heat2.js"], subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 30",
      title: "සර්ල් ක්‍රමයෙන් ලෝහයක තාප සන්නායකතාව සෙවීම",
      en: "Thermal conductivity of a metal by Searle's method", mins: 15, c1: "#fbf0e6", c2: "#efcfae"
    },
    {
      id: "cell31", file: ["px-heat.js", "px-elec.js"], subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 31",
      title: "ශුෂ්ක කෝෂයක අභ්‍යන්තර ප්‍රතිරෝධය හා විද්‍යුත් ගාමක බලය සෙවීම",
      en: "Internal resistance and e.m.f. of a dry cell", mins: 12, c1: "#e8f0ff", c2: "#c2d4fb"
    },
    {
      id: "bridge32", file: ["px-heat.js", "px-elec.js"], subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 32",
      title: "මීටර සේතුව භාවිතයෙන් ලෝහයක (Cu) ප්‍රතිරෝධයේ උෂ්ණත්ව සංගුණකය සෙවීම",
      en: "Temperature coefficient of resistance of copper with a metre bridge", mins: 15, c1: "#fdf3e7", c2: "#f1d6b0"
    },
    {
      id: "pot33", file: ["px-heat.js", "px-pot.js"], subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 33",
      title: "විභවමානය භාවිතයෙන් කෝෂ දෙකක විද්‍යුත් ගාමක බල සංසන්දනය කිරීම",
      en: "Comparing the e.m.f.s of two cells with the potentiometer", mins: 12, c1: "#eaf1ff", c2: "#c4d6fa"
    },
    {
      id: "pot34", file: ["px-heat.js", "px-pot.js"], subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 34",
      title: "විභවමානය භාවිතයෙන් කෝෂයක අභ්‍යන්තර ප්‍රතිරෝධය සෙවීම",
      en: "Internal resistance of a cell with the potentiometer", mins: 15, c1: "#eef0ff", c2: "#cdd1fb"
    },
    {
      id: "diode35", file: ["px-heat.js", "px-pot.js", "px-semi.js"], subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 35",
      title: "පෙර නැඹුරු කළ අර්ධ සන්නායක ඩයෝඩයක I-V වක්‍රය ගොඩනැගීම",
      en: "I–V curve of a forward-biased semiconductor diode", mins: 12, c1: "#eef6ff", c2: "#c6dcf6"
    },
    {
      id: "tr36", file: ["px-heat.js", "px-pot.js", "px-semi.js"], subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 36",
      title: "පොදු විමෝචක වින්‍යාසයේ ට්‍රාන්සිස්ටරයක IB හා IC අතර සංක්‍රාමණ ලාක්ෂණික වක්‍රය ගොඩනැගීම",
      en: "Transfer characteristic IC–IB of a transistor (common emitter)", mins: 15, c1: "#f3eeff", c2: "#d9cbff"
    },
    {
      id: "gate37", file: ["px-heat.js", "px-pot.js", "px-semi.js"], subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 37",
      title: "සරල මූලික තාර්කික ද්වාරවල සත්‍යතා වගු පරීක්ෂණාත්මකව විමර්ශනය කර ද්වාර හඳුනා ගැනීම",
      en: "Truth tables of logic gates and identifying the gates", mins: 12, c1: "#e9f7ff", c2: "#bfe3f7"
    },
    {
      id: "young38", file: ["px-heat.js", "px-mech.js"], subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 38",
      title: "කම්බියක ආකාරයෙන් ඇති ලෝහයක (වානේ) යංමාපාංකය සෙවීම",
      en: "Young's modulus of steel in the form of a wire", mins: 15, c1: "#f1f3f6", c2: "#d3d9e1"
    },
    {
      id: "visc39", file: ["px-heat.js", "px-mech.js"], subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 39",
      title: "පොයිසෙල් සූත්‍රය භාවිතයෙන් කේශික ප්‍රවාහ ක්‍රමයෙන් ජලයේ දුස්ස්‍රාවිතා සංගුණකය සෙවීම",
      en: "Viscosity of water by capillary flow (Poiseuille)", mins: 15, c1: "#e6f6ff", c2: "#b9e0f6"
    },
    {
      id: "slide40", file: ["px-heat.js", "px-mech.js", "px-surf.js"], subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 40",
      title: "අන්වීක්ෂ කදාවක් භාවිතයෙන් ජලයේ පෘෂ්ඨික ආතතිය සෙවීම",
      en: "Surface tension of water with a microscope slide", mins: 12, c1: "#eefaf7", c2: "#c4ebe1"
    },
    {
      id: "cap41", file: ["px-heat.js", "px-mech.js", "px-surf.js"], subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 41",
      title: "කේශික උද්ගමන ක්‍රමයෙන් ජලයේ පෘෂ්ඨික ආතතිය සෙවීම",
      en: "Surface tension of water by capillary rise", mins: 15, c1: "#e8f4ff", c2: "#c0dcf7"
    },
    {
      id: "jaeger42", file: ["px-heat.js", "px-mech.js", "px-surf.js"], subject: "physics", subj: "භෞතික විද්‍යාව", no: "පරීක්ෂණ අංක 42",
      title: "යේගර් ක්‍රමයෙන් ද්‍රවයක පෘෂ්ඨික ආතතිය සෙවීම",
      en: "Surface tension of a liquid by Jaeger's method", mins: 15, c1: "#fff8e6", c2: "#f3e1a8"
    },
    {
      id: "o2_5", file: ["px-chem2.js", "px-chem6.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 5",
      title: "වායුවක (O₂) මවුලික පරිමාව පරීක්ෂණාත්මකව නිර්ණය කිරීම",
      en: "Molar volume of a gas (oxygen from KMnO₄)", mins: 15, c1: "#f6eefb", c2: "#ddc6ee"
    },
    {
      id: "mg6", file: ["px-chem2.js", "px-chem6.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 6",
      title: "හයිඩ්‍රජන්හි මවුලික පරිමාව භාවිතයෙන් මැග්නීසියම්හි සාපේක්ෂ පරමාණුක ස්කන්ධය නිර්ණය කිරීම",
      en: "Relative atomic mass of Mg from the volume of hydrogen", mins: 15, c1: "#eef4fa", c2: "#cbdbec"
    },
    {
      id: "neut7", file: ["px-chem2.js", "px-chem6.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 7",
      title: "අම්ල/භස්ම උදාසීනීකරණයේ එන්තැල්පිය පරීක්ෂණාත්මකව නිර්ණය කිරීම",
      en: "Enthalpy of acid/base neutralisation", mins: 15, c1: "#fff1ea", c2: "#f8cdb6"
    },
    {
      id: "hess8", file: ["px-chem2.js", "px-chem6.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 8",
      title: "පරීක්ෂණ මගින් හෙස් නියමය සත්‍යාපනය කිරීම",
      en: "Verifying Hess's law by experiment", mins: 20, c1: "#fdf0f0", c2: "#f2c4c4"
    },
    {
      id: "flame10", file: ["px-chem2.js", "px-chem6.js", "px-chem7.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 10",
      title: "දැලි පරීක්ෂාවෙන් සංයෝගවල මූලද්‍රව්‍ය හඳුනා ගැනීම (Li, Na, K, Ca, Sr, Ba)",
      en: "Identifying elements in compounds by the flame test", mins: 12, c1: "#fff4e6", c2: "#ffd0a0"
    },
    {
      id: "halide13", file: ["px-chem2.js", "px-chem3.js", "px-chem6.js", "px-chem7.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 13",
      title: "හේලයිඩ හඳුනා ගැනීම",
      en: "Identification of halides (Cl⁻, Br⁻, I⁻)", mins: 12, c1: "#fbf8e8", c2: "#eee3a8"
    },
    {
      id: "thio14", file: ["px-chem2.js", "px-chem4.js", "px-chem8.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 14",
      title: "KIO₃ හා KI භාවිතයෙන් තයෝසල්ෆේට් අයන ද්‍රාවණයක් සම්මතකරණය කිරීම",
      en: "Standardising a thiosulphate solution with KIO₃ and KI", mins: 15, c1: "#f3f0ff", c2: "#cfc6f5"
    },
    {
      id: "fe19", file: ["px-chem2.js", "px-chem4.js", "px-chem6.js", "px-chem8.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 19",
      title: "ආම්ලික KMnO₄ භාවිතයෙන් ෆෙරස් අයන ද්‍රාවණයක සාන්ද්‍රණය නිර්ණය කිරීම",
      en: "Concentration of an Fe²⁺ solution with acidified KMnO₄", mins: 15, c1: "#fdeef6", c2: "#f1c0da"
    },
    {
      id: "mn22", file: ["px-chem2.js", "px-chem3.js", "px-chem6.js", "px-chem7.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 22",
      title: "රෙඩොක්ස් ප්‍රතික්‍රියා භාවිතයෙන් මැංගනීස්හි විවිධ ඔක්සිකරණ අවස්ථා (+2, +4, +6, +7) නිරීක්ෂණය කිරීම",
      en: "Oxidation states of manganese by redox reactions", mins: 10, c1: "#f8ecf8", c2: "#e3bfe3"
    },
    {
      id: "ions23", file: ["px-chem2.js", "px-chem3.js", "px-chem6.js", "px-chem7.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 23",
      title: "NaOH හා NH₃ භාවිතයෙන් Ni²⁺, Fe²⁺, Fe³⁺, Cu²⁺ හා Cr³⁺ අයන හඳුනා ගැනීමේ පරීක්ෂා",
      en: "Tests for Ni²⁺, Fe²⁺, Fe³⁺, Cu²⁺ and Cr³⁺ ions", mins: 15, c1: "#eaf6f0", c2: "#bfe3cf"
    },
    {
      id: "mgrate", file: "px-chem.js", subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 30",
      title: "Mg සහ අම්ලය අතර ප්‍රතික්‍රියාවේ ශීඝ්‍රතාව කෙරෙහි අම්ල සාන්ද්‍රණයේ බලපෑම පරීක්ෂණාත්මකව නිර්ණය කිරීම",
      en: "Effect of acid concentration on the rate of the Mg + HCl reaction", mins: 15, c1: "#dcf5ea", c2: "#b5e8d2"
    },
    {
      id: "thio31", file: "px-chem2.js", subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 31",
      title: "Na₂S₂O₃ සහ HNO₃ අතර ප්‍රතික්‍රියාවේ ශීඝ්‍රතාව කෙරෙහි සාන්ද්‍රණයේ බලපෑම පරීක්ෂණාත්මකව නිර්ණය කිරීම",
      en: "Effect of concentration on the rate of the Na₂S₂O₃ + HNO₃ reaction", mins: 15, c1: "#fff6d8", c2: "#f6e3a0"
    },
    {
      id: "clock32", file: "px-chem2.js", subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 32",
      title: "Fe³⁺ සහ I⁻ අතර ප්‍රතික්‍රියාවේ Fe³⁺ සම්බන්ධයෙන් ප්‍රතික්‍රියා පෙළ පරීක්ෂණාත්මකව නිර්ණය කිරීම",
      en: "Order of the Fe³⁺ + I⁻ reaction (iodine clock)", mins: 15, c1: "#e2e6ff", c2: "#b9c3ff"
    },
    {
      id: "eq33", file: ["px-chem2.js", "px-chem3.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 33",
      title: "Fe³⁺ සහ SCN⁻ පද්ධතිය භාවිතයෙන් ගතික සමතුලිත පද්ධතියක ලක්ෂණ පරීක්ෂණාත්මකව අධ්‍යයනය කිරීම",
      en: "Dynamic equilibrium with Fe³⁺ and SCN⁻ (Le Chatelier)", mins: 12, c1: "#ffe9e3", c2: "#ffbfb0"
    },
    {
      id: "no2_34", file: ["px-chem2.js", "px-chem3.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 34",
      title: "NO₂(g) සහ N₂O₄(g) පද්ධතිය කෙරෙහි උෂ්ණත්වයේ බලපෑම පරීක්ෂණාත්මකව අධ්‍යයනය කිරීම",
      en: "Effect of temperature on the NO₂ / N₂O₄ equilibrium", mins: 12, c1: "#fbeee2", c2: "#e9c6a3"
    },
    {
      id: "ph35", file: ["px-chem2.js", "px-chem3.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 35",
      title: "ලවණවල ජලීය ද්‍රාවණවල ආම්ලික/භාස්මික/උදාසීන ස්වභාවය pH පරීක්ෂා කිරීමෙන් නිර්ණය කිරීම",
      en: "Acidic, basic or neutral salts by pH", mins: 12, c1: "#eefbe9", c2: "#c9efb9"
    },
    {
      id: "tit36", file: ["px-chem2.js", "px-chem3.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 36",
      title: "ෆිනොල්ප්තලීන් හා මෙතිල් ඔරේන්ජ් භාවිතයෙන් Na₂CO₃ සහ HCl අතර අනුමාපනය",
      en: "Na₂CO₃ + HCl titration with two indicators", mins: 12, c1: "#fff0f6", c2: "#ffc7df"
    },
    {
      id: "ksp37", file: ["px-chem2.js", "px-chem4.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 37",
      title: "Ca(OH)₂ හි ද්‍රාව්‍යතා ගුණිතය පරීක්ෂණාත්මකව නිර්ණය කිරීම",
      en: "Solubility product of Ca(OH)₂ (common ion, temperature and pH)", mins: 15, c1: "#f3f6ec", c2: "#d9e6c3"
    },
    {
      id: "kd38", file: ["px-chem2.js", "px-chem4.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 38",
      title: "ජලය හා බියුටන්-1-ඕල් අතර එතනොයික් අම්ලයේ ව්‍යාප්ති සංගුණකය පරීක්ෂණාත්මකව නිර්ණය කිරීම",
      en: "Distribution coefficient of ethanoic acid between water and butan-1-ol", mins: 15, c1: "#fff7e6", c2: "#f7dca5"
    },
    {
      id: "metal39", file: ["px-chem2.js", "px-chem4.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 39",
      title: "විද්‍යුත් රසායනික ශ්‍රේණියේ පොදු ලෝහවල සාපේක්ෂ පිහිටීම් පරීක්ෂණාත්මකව නිර්ණය කිරීම",
      en: "Relative positions of metals in the electrochemical series", mins: 15, c1: "#e8f2ff", c2: "#bcd6f7"
    },
    {
      id: "agcl40", file: ["px-chem2.js", "px-chem4.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 40",
      title: "සම්මත Ag(s), AgCl(s) | Cl⁻(aq) ඉලෙක්ට්‍රෝඩය පිළියෙල කිරීම",
      en: "Preparing a standard Ag/AgCl reference electrode", mins: 12, c1: "#f1f1f4", c2: "#d4d5dd"
    },
    {
      id: "soap41", file: ["px-chem2.js", "px-chem4.js", "px-chem5.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 41",
      title: "රසායනාගාරයේ දී සබන් සාම්පලයක් පිළියෙල කිරීම",
      en: "Preparing a soap sample in the laboratory", mins: 15, c1: "#fdf8ec", c2: "#efe2bf"
    },
    {
      id: "steam42", file: ["px-chem2.js", "px-chem4.js", "px-chem5.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 42",
      title: "හුමාල ආසවනයෙන් සගන්ධ තෙල් නිස්සාරණය කිරීම",
      en: "Extracting essential oil (cinnamon) by steam distillation", mins: 15, c1: "#f5f1e8", c2: "#dccfb3"
    },
    {
      id: "bio43", file: ["px-chem2.js", "px-chem4.js", "px-chem5.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 43",
      title: "ජෛව ඩීසල් පිළියෙල කිරීම",
      en: "Preparing biodiesel", mins: 12, c1: "#fbf6e2", c2: "#ecdc9c"
    },
    {
      id: "vin44", file: ["px-chem2.js", "px-chem4.js", "px-chem5.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 44",
      title: "විනාකිරිවල ඇසිටික් අම්ල ප්‍රතිශතය නිර්ණය කිරීම",
      en: "Percentage of acetic acid in vinegar", mins: 12, c1: "#fff2f7", c2: "#f6c9dc"
    },
    {
      id: "do45", file: ["px-chem2.js", "px-chem4.js", "px-chem5.js"], subject: "chemistry", subj: "රසායන විද්‍යාව", no: "පරීක්ෂණ අංක 45",
      title: "වින්ක්ලර් ක්‍රමයෙන් ජලයේ ද්‍රාවිත ඔක්සිජන් ප්‍රමාණය නිර්ණය කිරීම",
      en: "Dissolved oxygen in water by the Winkler method", mins: 15, c1: "#eaf3ff", c2: "#bcd3f2"
    }
  ];
  const defs = {};            // registered practicals (from their files)
  const PX = window.PX = { ver, store, esc, register(d) { defs[d.id] = d; } };

  const ART = {
    pot33: '<svg viewBox="0 0 320 138" aria-hidden="true"><rect width="320" height="138" fill="#eaf1ff"/><rect x="20" y="92" width="280" height="22" rx="4" fill="#a87b4f"/><rect x="30" y="96" width="260" height="8" fill="#efe6cc"/><line x1="30" y1="92" x2="290" y2="92" stroke="#ccd" stroke-width="2"/><rect x="196" y="76" width="10" height="16" fill="#2b3038"/><rect x="40" y="22" width="44" height="34" rx="4" fill="#1b1d22"/><rect x="104" y="30" width="22" height="34" rx="4" fill="#fff" fill-opacity=".6" stroke="#99a"/><rect x="140" y="30" width="22" height="34" rx="4" fill="#c97b4a"/><path d="M236 50 a24 24 0 0 1 48 0z" fill="#f7f5ee" stroke="#2b3038" stroke-width="4"/><line x1="260" y1="50" x2="260" y2="30" stroke="#c81e1e" stroke-width="2.5"/></svg>',
    pot34: '<svg viewBox="0 0 320 138" aria-hidden="true"><rect width="320" height="138" fill="#eef0ff"/><rect x="20" y="92" width="280" height="22" rx="4" fill="#a87b4f"/><rect x="30" y="96" width="260" height="8" fill="#efe6cc"/><rect x="174" y="76" width="10" height="16" fill="#2b3038"/><rect x="40" y="30" width="26" height="46" rx="8" fill="#1f6feb"/><rect x="90" y="40" width="70" height="30" rx="4" fill="#3a2a1c"/><g fill="#c9a24a"><circle cx="104" cy="40" r="4"/><circle cx="118" cy="40" r="4"/><circle cx="132" cy="40" r="4"/><circle cx="146" cy="40" r="4"/></g><line x1="210" y1="70" x2="300" y2="18" stroke="#e8590c" stroke-width="3" stroke-dasharray="6 5"/><g fill="#e8590c"><circle cx="226" cy="61" r="4"/><circle cx="250" cy="47" r="4"/><circle cx="276" cy="32" r="4"/></g></svg>',
    diode35: '<svg viewBox="0 0 320 138" aria-hidden="true"><rect width="320" height="138" fill="#eef6ff"/><line x1="40" y1="118" x2="290" y2="118" stroke="#333" stroke-width="2"/><line x1="40" y1="118" x2="40" y2="16" stroke="#333" stroke-width="2"/><path d="M42 117 C150 116 196 112 214 96 C232 78 244 46 256 18" fill="none" stroke="#1c7ed6" stroke-width="4"/><line x1="198" y1="118" x2="262" y2="16" stroke="#e8590c" stroke-width="2" stroke-dasharray="5 4"/><rect x="80" y="40" width="60" height="18" rx="9" fill="#1a1a1a"/><rect x="124" y="40" width="7" height="18" fill="#d7dadf"/><line x1="60" y1="49" x2="160" y2="49" stroke="#9aa" stroke-width="2"/></svg>',
    tr36: '<svg viewBox="0 0 320 138" aria-hidden="true"><rect width="320" height="138" fill="#f3eeff"/><line x1="40" y1="118" x2="290" y2="118" stroke="#333" stroke-width="2"/><line x1="40" y1="118" x2="40" y2="16" stroke="#333" stroke-width="2"/><path d="M42 117 C60 112 70 104 82 98 L280 24" fill="none" stroke="#7048e8" stroke-width="4"/><rect x="200" y="78" width="26" height="30" rx="4" fill="#1a1a1a"/><g stroke="#c0c6cc" stroke-width="3"><line x1="206" y1="108" x2="206" y2="122"/><line x1="213" y1="108" x2="213" y2="122"/><line x1="220" y1="108" x2="220" y2="122"/></g></svg>',
    gate37: '<svg viewBox="0 0 320 138" aria-hidden="true"><rect width="320" height="138" fill="#e9f7ff"/><rect x="20" y="30" width="280" height="84" rx="6" fill="#f4f4ef"/><rect x="110" y="58" width="96" height="30" rx="3" fill="#16181c"/><text x="158" y="78" fill="#d9dde3" font-size="13" font-family="monospace" text-anchor="middle">SN7408N</text><circle cx="58" cy="54" r="9" fill="#ff2a2a"/><circle cx="58" cy="92" r="9" fill="#ff2a2a" opacity=".35"/><circle cx="262" cy="72" r="11" fill="#2f6bff"/><circle cx="262" cy="72" r="20" fill="#2f6bff" opacity=".25"/></svg>',
    young38: '<svg viewBox="0 0 320 138" aria-hidden="true"><rect width="320" height="138" fill="#f1f3f6"/><rect x="100" y="6" width="120" height="12" fill="#6b4a2f"/><line x1="146" y1="18" x2="146" y2="104" stroke="#9aa3ad" stroke-width="2"/><line x1="174" y1="18" x2="174" y2="112" stroke="#9aa3ad" stroke-width="2"/><rect x="132" y="56" width="10" height="44" fill="#f4f1e6" stroke="#999"/><rect x="176" y="70" width="10" height="16" fill="#d9d4c4" stroke="#999"/><rect x="136" y="104" width="20" height="18" fill="#3c4048"/><rect x="160" y="112" width="28" height="4" fill="#9aa3ad"/><g fill="#8a6a3a"><rect x="162" y="104" width="24" height="7"/><rect x="162" y="96" width="24" height="7"/></g></svg>',
    visc39: '<svg viewBox="0 0 320 138" aria-hidden="true"><rect width="320" height="138" fill="#e6f6ff"/><rect x="30" y="20" width="44" height="60" rx="6" fill="#fff" fill-opacity=".6" stroke="#99a"/><rect x="33" y="34" width="38" height="44" rx="4" fill="#a9d6ff"/><path d="M72 74 C100 92 110 60 130 60" fill="none" stroke="#3a3a3a" stroke-width="6"/><rect x="130" y="56" width="120" height="8" rx="4" fill="#fff" stroke="#99a"/><circle cx="254" cy="78" r="3.5" fill="#5aa9e6"/><circle cx="254" cy="94" r="3" fill="#5aa9e6"/><rect x="240" y="100" width="28" height="34" rx="3" fill="#fff" fill-opacity=".6" stroke="#99a"/><rect x="242" y="118" width="24" height="14" fill="#a9d6ff"/></svg>',
    slide40: '<svg viewBox="0 0 320 138" aria-hidden="true"><rect width="320" height="138" fill="#eefaf7"/><rect x="156" y="20" width="8" height="70" fill="#9aa3ad"/><rect x="70" y="16" width="180" height="6" fill="#c9a24a"/><line x1="80" y1="22" x2="80" y2="60" stroke="#aaa"/><rect x="50" y="60" width="60" height="16" fill="#dff1ff" stroke="#8ab"/><line x1="240" y1="22" x2="240" y2="76" stroke="#aaa"/><rect x="220" y="76" width="40" height="4" fill="#9aa3ad"/><path d="M36 80 h88 v46 h-88z" fill="#fff" fill-opacity=".5" stroke="#99a"/><rect x="38" y="78" width="84" height="46" fill="#a9d6ff" opacity=".8"/></svg>',
    cap41: '<svg viewBox="0 0 320 138" aria-hidden="true"><rect width="320" height="138" fill="#e8f4ff"/><path d="M60 70 h120 v60 h-120z" fill="#fff" fill-opacity=".5" stroke="#99a"/><rect x="62" y="80" width="116" height="48" fill="#a9d6ff" opacity=".8"/><rect x="114" y="8" width="12" height="110" fill="#fff" fill-opacity=".7" stroke="#99a"/><rect x="117" y="26" width="6" height="56" fill="#5aa9e6"/><line x1="130" y1="50" x2="130" y2="80" stroke="#555" stroke-width="2"/><circle cx="256" cy="54" r="34" fill="#eef2f5" stroke="#3b4752" stroke-width="5"/><line x1="222" y1="54" x2="290" y2="54" stroke="#222" stroke-width="2"/><line x1="256" y1="20" x2="256" y2="88" stroke="#222" stroke-width="2"/></svg>',
    jaeger42: '<svg viewBox="0 0 320 138" aria-hidden="true"><rect width="320" height="138" fill="#fff8e6"/><circle cx="60" cy="90" r="32" fill="#fff" fill-opacity=".5" stroke="#99a" stroke-width="2"/><path d="M48 20 l12 22 l12 -22z" fill="#fff" fill-opacity=".6" stroke="#99a"/><rect x="138" y="20" width="8" height="96" fill="#fff" stroke="#99a"/><rect x="164" y="20" width="8" height="96" fill="#fff" stroke="#99a"/><rect x="139" y="40" width="6" height="76" fill="#f2d27a"/><rect x="165" y="70" width="6" height="46" fill="#f2d27a"/><path d="M138 116 q17 18 34 0" fill="none" stroke="#99a" stroke-width="8"/><rect x="250" y="70" width="50" height="58" fill="#a9d6ff" opacity=".7" stroke="#99a"/><rect x="270" y="20" width="6" height="74" fill="#fff" stroke="#99a"/><circle cx="273" cy="100" r="7" fill="#fff" stroke="#9ab"/></svg>',
    o2_5: '<svg viewBox="0 0 320 138" aria-hidden="true"><rect width="320" height="138" fill="#f6eefb"/><rect x="50" y="22" width="18" height="70" rx="9" fill="#fff" fill-opacity=".6" stroke="#99a"/><rect x="52" y="76" width="14" height="14" rx="6" fill="#3a0f4a"/><path d="M55 104 l4 -12 l4 12z" fill="#5a8dff"/><path d="M60 22 C80 6 120 8 140 40" fill="none" stroke="#99a" stroke-width="4"/><rect x="120" y="40" width="60" height="84" rx="6" fill="#fff" fill-opacity=".5" stroke="#99a"/><rect x="123" y="70" width="54" height="52" fill="#bfe3ff"/><path d="M175 44 C220 30 230 60 236 90" fill="none" stroke="#99a" stroke-width="4"/><rect x="220" y="86" width="60" height="40" rx="4" fill="#fff" fill-opacity=".5" stroke="#99a"/><rect x="222" y="104" width="56" height="20" fill="#bfe3ff"/></svg>',
    mg6: '<svg viewBox="0 0 320 138" aria-hidden="true"><rect width="320" height="138" fill="#eef4fa"/><path d="M90 60 h140 v70 h-140z" fill="#fff" fill-opacity=".5" stroke="#99a"/><rect x="92" y="74" width="136" height="54" fill="#bfe3ff" opacity=".9"/><rect x="150" y="8" width="20" height="112" rx="10" fill="#fff" fill-opacity=".6" stroke="#99a"/><rect x="152" y="54" width="16" height="64" fill="#bfe3ff"/><rect x="156" y="104" width="8" height="12" fill="#d9dde2"/><g fill="#fff" stroke="#9ab"><circle cx="160" cy="92" r="3"/><circle cx="158" cy="78" r="2.5"/><circle cx="162" cy="66" r="2"/></g></svg>',
    neut7: '<svg viewBox="0 0 320 138" aria-hidden="true"><rect width="320" height="138" fill="#fff1ea"/><path d="M120 50 h80 l-8 76 h-64z" fill="#f4f4f0" stroke="#bbb" stroke-width="2"/><path d="M126 76 h68 l-5 48 h-58z" fill="#eaf6ff"/><rect x="176" y="10" width="6" height="104" fill="#fff" stroke="#c33"/><rect x="177" y="56" width="4" height="58" fill="#d62828"/><rect x="140" y="20" width="4" height="90" fill="#fff" stroke="#99a" transform="rotate(-10 142 60)"/><text x="250" y="80" fill="#e8590c" font-size="30" font-family="sans-serif" font-weight="700">ΔH</text></svg>',
    hess8: '<svg viewBox="0 0 320 138" aria-hidden="true"><rect width="320" height="138" fill="#fdf0f0"/><g font-family="sans-serif" font-weight="700" fill="#333"><text x="30" y="36" font-size="16">A</text><text x="270" y="110" font-size="16">B</text></g><path d="M50 40 C90 20 140 20 160 60" fill="none" stroke="#e8590c" stroke-width="4"/><path d="M160 60 C190 100 230 110 262 104" fill="none" stroke="#e8590c" stroke-width="4"/><path d="M50 44 C80 110 200 124 262 108" fill="none" stroke="#1c7ed6" stroke-width="4" stroke-dasharray="7 5"/><circle cx="160" cy="60" r="6" fill="#e8590c"/><text x="168" y="54" font-size="12" fill="#e8590c" font-family="sans-serif">ΔH₁ + ΔH₂</text><text x="110" y="126" font-size="12" fill="#1c7ed6" font-family="sans-serif">ΔH₃ + ΔH₄</text></svg>',
    flame10: '<svg viewBox="0 0 320 138" aria-hidden="true"><rect width="320" height="138" fill="#fff4e6"/><rect x="150" y="96" width="20" height="36" fill="#9aa3ad"/><path d="M160 20 C140 50 146 80 160 96 C174 80 180 50 160 20z" fill="#ffb300" opacity=".85"/><path d="M160 50 C152 70 154 84 160 96 C166 84 168 70 160 50z" fill="#5a8dff"/><g opacity=".9"><circle cx="40" cy="110" r="10" fill="#ff1744"/><circle cx="70" cy="110" r="10" fill="#c084fc"/><circle cx="250" cy="110" r="10" fill="#ff6a1a"/><circle cx="280" cy="110" r="10" fill="#9be15d"/></g><line x1="186" y1="60" x2="250" y2="40" stroke="#9aa0a6" stroke-width="3"/><circle cx="184" cy="61" r="4" fill="none" stroke="#9aa0a6" stroke-width="2"/></svg>',
    halide13: '<svg viewBox="0 0 320 138" aria-hidden="true"><rect width="320" height="138" fill="#fbf8e8"/><g stroke="#aaa" fill="#fff" fill-opacity=".6"><path d="M80 14 h24 v100 a12 12 0 0 1 -24 0z"/><path d="M148 14 h24 v100 a12 12 0 0 1 -24 0z"/><path d="M216 14 h24 v100 a12 12 0 0 1 -24 0z"/></g><path d="M81 70 h22 v44 a11 11 0 0 1 -22 0z" fill="#eef2f6"/><path d="M149 70 h22 v44 a11 11 0 0 1 -22 0z" fill="#f3ebc4"/><path d="M217 70 h22 v44 a11 11 0 0 1 -22 0z" fill="#f2d64b"/><ellipse cx="92" cy="118" rx="9" ry="5" fill="#fff"/><ellipse cx="160" cy="118" rx="9" ry="5" fill="#efe2b0"/><ellipse cx="228" cy="118" rx="9" ry="5" fill="#e6c021"/></svg>',
    thio14: '<svg viewBox="0 0 320 138" aria-hidden="true"><rect width="320" height="138" fill="#f3f0ff"/><rect x="154" y="4" width="10" height="70" fill="#fff" stroke="#99a"/><rect x="155" y="26" width="8" height="48" fill="#e3f2ff"/><rect x="150" y="76" width="18" height="5" fill="#1e40af"/><path d="M130 132 l12 -36 v-10 h34 v10 l12 36z" fill="#fff" fill-opacity=".5" stroke="#99a"/><path d="M133 130 l8 -24 h36 l8 24z" fill="#1b2a6e" fill-opacity=".85"/><circle cx="60" cy="96" r="22" fill="#e9b43a" opacity=".8"/><circle cx="258" cy="96" r="22" fill="#f6f8fb" stroke="#ccd"/><path d="M90 96 h20 m-6 -5 l6 5 -6 5 M212 96 h20 m-6 -5 l6 5 -6 5" stroke="#556" stroke-width="2.5" fill="none"/></svg>',
    fe19: '<svg viewBox="0 0 320 138" aria-hidden="true"><rect width="320" height="138" fill="#fdeef6"/><rect x="194" y="4" width="10" height="70" fill="#fff" stroke="#99a"/><rect x="195" y="26" width="8" height="48" fill="#7a1a7a"/><rect x="190" y="76" width="18" height="5" fill="#1e40af"/><path d="M170 132 l12 -36 v-10 h34 v10 l12 36z" fill="#fff" fill-opacity=".5" stroke="#d99"/><path d="M173 130 l8 -24 h36 l8 24z" fill="#f4c6dc" fill-opacity=".9"/><path d="M60 128 q-30 0 -30 -28 q0 -24 26 -28 v-56 h10 v56 q26 4 26 28 q0 28 -32 28z" fill="#fff" fill-opacity=".5" stroke="#99a" stroke-width="2"/><path d="M34 104 q0 -20 26 -22 q26 2 26 22 q0 22 -26 22 q-26 0 -26 -22z" fill="#eef6e2"/><line x1="54" y1="40" x2="66" y2="40" stroke="#111" stroke-width="2"/></svg>',
    mn22: '<svg viewBox="0 0 320 138" aria-hidden="true"><rect width="320" height="138" fill="#f8ecf8"/><g stroke="#aaa" fill="#fff" fill-opacity=".6"><path d="M50 14 h24 v100 a12 12 0 0 1 -24 0z"/><path d="M118 14 h24 v100 a12 12 0 0 1 -24 0z"/><path d="M186 14 h24 v100 a12 12 0 0 1 -24 0z"/><path d="M254 14 h24 v100 a12 12 0 0 1 -24 0z"/></g><path d="M51 60 h22 v54 a11 11 0 0 1 -22 0z" fill="#8e1f8f"/><path d="M119 60 h22 v54 a11 11 0 0 1 -22 0z" fill="#1f7a3c"/><path d="M187 60 h22 v54 a11 11 0 0 1 -22 0z" fill="#b89a6e"/><ellipse cx="198" cy="118" rx="9" ry="6" fill="#4a2c14"/><path d="M255 60 h22 v54 a11 11 0 0 1 -22 0z" fill="#f9e9ee"/><g font-family="sans-serif" font-size="13" font-weight="700" fill="#333" text-anchor="middle"><text x="62" y="10">+7</text><text x="130" y="10">+6</text><text x="198" y="10">+4</text><text x="266" y="10">+2</text></g></svg>',
    ions23: '<svg viewBox="0 0 320 138" aria-hidden="true"><rect width="320" height="138" fill="#eaf6f0"/><g stroke="#aaa" fill="#fff" fill-opacity=".6"><path d="M36 14 h22 v100 a11 11 0 0 1 -22 0z"/><path d="M92 14 h22 v100 a11 11 0 0 1 -22 0z"/><path d="M148 14 h22 v100 a11 11 0 0 1 -22 0z"/><path d="M204 14 h22 v100 a11 11 0 0 1 -22 0z"/><path d="M260 14 h22 v100 a11 11 0 0 1 -22 0z"/></g><path d="M37 60 h20 v54 a10 10 0 0 1 -20 0z" fill="#6fbf73"/><path d="M93 60 h20 v54 a10 10 0 0 1 -20 0z" fill="#cfe8c0"/><path d="M149 60 h20 v54 a10 10 0 0 1 -20 0z" fill="#8b3a12"/><path d="M205 60 h20 v54 a10 10 0 0 1 -20 0z" fill="#1d3fbf"/><path d="M261 60 h20 v54 a10 10 0 0 1 -20 0z" fill="#2e8b57"/></svg>',
    steam28: '<svg viewBox="0 0 320 138" aria-hidden="true"><rect width="320" height="138" fill="#f1f5fb"/><rect x="40" y="40" width="54" height="66" rx="8" fill="#b9c0c8"/><path d="M60 40 C60 18 150 14 176 34" fill="none" stroke="#5b4a3a" stroke-width="4"/><rect x="170" y="24" width="18" height="30" rx="6" fill="#fff" fill-opacity=".6" stroke="#99a"/><path d="M188 40 C210 40 220 50 224 70" fill="none" stroke="#99a" stroke-width="3"/><path d="M204 64 h50 v56 h-50z" fill="#d08a57"/><path d="M208 80 h42 v38 h-42z" fill="#a9d6ff" opacity=".9"/><g fill="#fff" opacity=".8"><circle cx="226" cy="74" r="5"/><circle cx="236" cy="66" r="4"/></g><rect x="118" y="20" width="6" height="96" fill="#e9e2d0"/></svg>',
    dew29: '<svg viewBox="0 0 320 138" aria-hidden="true"><rect width="320" height="138" fill="#eef7f6"/><path d="M80 40 h60 v80 h-60z" fill="#d08a57"/><path d="M80 40 h60 v80 h-60z" fill="#fff" opacity=".45"/><path d="M84 70 h52 v48 h-52z" fill="#a9d6ff" opacity=".8"/><rect x="104" y="58" width="12" height="10" rx="2" fill="#f2fbff" stroke="#9bd"/><path d="M180 40 h60 v80 h-60z" fill="#d08a57"/><rect x="128" y="12" width="5" height="90" fill="#fff" stroke="#c33"/><rect x="129" y="74" width="3" height="28" fill="#d62828"/><g fill="#fff" opacity=".9"><circle cx="90" cy="60" r="2"/><circle cx="98" cy="86" r="1.6"/><circle cx="124" cy="100" r="2"/><circle cx="88" cy="108" r="1.4"/></g></svg>',
    searle30: '<svg viewBox="0 0 320 138" aria-hidden="true"><rect width="320" height="138" fill="#fbf0e6"/><rect x="40" y="60" width="240" height="30" rx="4" fill="#8b5e34"/><rect x="30" y="68" width="260" height="14" rx="7" fill="#c97b4a"/><rect x="14" y="58" width="26" height="34" rx="6" fill="#b9c0c8"/><path d="M240 64 q8 -10 16 0 q8 10 16 0" fill="none" stroke="#b87333" stroke-width="5"/><g fill="#fff" stroke="#c33"><rect x="98" y="14" width="5" height="56"/><rect x="150" y="14" width="5" height="56"/><rect x="232" y="18" width="5" height="50"/><rect x="262" y="18" width="5" height="50"/></g><g fill="#d62828"><rect x="99" y="34" width="3" height="36"/><rect x="151" y="44" width="3" height="26"/><rect x="233" y="52" width="3" height="16"/><rect x="263" y="56" width="3" height="12"/></g></svg>',
    cell31: '<svg viewBox="0 0 320 138" aria-hidden="true"><rect width="320" height="138" fill="#e8f0ff"/><rect x="40" y="50" width="30" height="60" rx="8" fill="#1f6feb"/><rect x="50" y="42" width="10" height="8" fill="#c0c6cc"/><rect x="110" y="76" width="90" height="18" rx="9" fill="#a87b4f"/><rect x="146" y="68" width="12" height="16" fill="#2b3038"/><rect x="230" y="40" width="64" height="46" rx="6" fill="#2b3038"/><text x="262" y="70" fill="#7cfc9a" font-size="15" font-family="monospace" text-anchor="middle">1.48V</text><path d="M55 42 C55 20 240 18 262 40" fill="none" stroke="#d62828" stroke-width="3"/><path d="M70 100 C100 120 120 110 130 94" fill="none" stroke="#222" stroke-width="3"/></svg>',
    bridge32: '<svg viewBox="0 0 320 138" aria-hidden="true"><rect width="320" height="138" fill="#fdf3e7"/><rect x="20" y="96" width="280" height="22" rx="4" fill="#a87b4f"/><rect x="30" y="100" width="260" height="8" fill="#efe6cc"/><line x1="30" y1="96" x2="290" y2="96" stroke="#ccd" stroke-width="2"/><rect x="150" y="80" width="10" height="16" fill="#2b3038"/><path d="M130 30 a26 26 0 0 1 52 0z" fill="#f7f5ee" stroke="#2b3038" stroke-width="4"/><line x1="156" y1="30" x2="160" y2="10" stroke="#c81e1e" stroke-width="2.5"/><rect x="236" y="20" width="44" height="54" rx="6" fill="#cfe6ff" opacity=".7" stroke="#99a"/><rect x="250" y="34" width="16" height="30" rx="5" fill="#b87333"/></svg>',
    soap41: '<svg viewBox="0 0 320 138" aria-hidden="true"><rect width="320" height="138" fill="#fdf8ec"/><path d="M110 120 l18 -60 v-30 h40 v30 l18 60z" fill="#fff" fill-opacity=".5" stroke="#c9b26a" stroke-width="2"/><path d="M114 118 l12 -36 h44 l12 36z" fill="#f3ead2"/><g fill="#f7f1df" stroke="#e2d4a8"><circle cx="138" cy="88" r="7"/><circle cx="156" cy="84" r="6"/><circle cx="148" cy="96" r="5"/></g><rect x="214" y="78" width="66" height="36" rx="10" fill="#f6efd9" stroke="#e2d4a8"/><g fill="#fff" stroke="#cce" ><circle cx="232" cy="66" r="7"/><circle cx="248" cy="58" r="5"/><circle cx="262" cy="68" r="6"/></g></svg>',
    steam42: '<svg viewBox="0 0 320 138" aria-hidden="true"><rect width="320" height="138" fill="#f5f1e8"/><circle cx="70" cy="88" r="30" fill="#fff" fill-opacity=".5" stroke="#99a" stroke-width="2"/><path d="M42 96 a30 30 0 0 0 56 0z" fill="#c89b6a" opacity=".8"/><rect x="64" y="30" width="12" height="32" fill="#fff" fill-opacity=".6" stroke="#99a"/><path d="M76 40 L230 82" stroke="#99a" stroke-width="12" stroke-linecap="round" opacity=".5"/><path d="M76 40 L230 82" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M220 92 h40 v34 h-40z" fill="#fff" fill-opacity=".5" stroke="#99a"/><path d="M222 108 h36 v16 h-36z" fill="#f3efe2"/><circle cx="234" cy="96" r="3" fill="#e9d9b0"/><path d="M60 118 l10 -14 l10 14z" fill="#5a8dff" opacity=".8"/></svg>',
    bio43: '<svg viewBox="0 0 320 138" aria-hidden="true"><rect width="320" height="138" fill="#fbf6e2"/><path d="M130 12 h60 l-6 70 l-20 18 v30 h-8 v-30 l-20 -18z" fill="#fff" fill-opacity=".55" stroke="#b9a06a" stroke-width="2"/><path d="M134 30 h52 l-3 32 h-46z" fill="#f1d36a" opacity=".9"/><path d="M137 62 h46 l-3 20 l-17 14 l-17 -14z" fill="#9a6b2f" opacity=".85"/><rect x="236" y="40" width="10" height="70" fill="#f5f1e6"/><path d="M234 40 q7 -26 14 0z" fill="#ffd27a"/><rect x="262" y="40" width="10" height="70" fill="#f5f1e6"/><path d="M262 40 q5 -14 10 0z" fill="#ffa53a"/><circle cx="268" cy="20" r="8" fill="#555" opacity=".35"/></svg>',
    vin44: '<svg viewBox="0 0 320 138" aria-hidden="true"><rect width="320" height="138" fill="#fff2f7"/><rect x="40" y="40" width="40" height="76" rx="8" fill="#fff" fill-opacity=".6" stroke="#99a"/><rect x="43" y="56" width="34" height="58" rx="6" fill="#f5e9c8"/><rect x="52" y="28" width="16" height="12" fill="#c81e1e"/><rect x="194" y="6" width="9" height="70" fill="#fff" stroke="#99a"/><rect x="195" y="26" width="7" height="50" fill="#e3f2ff"/><rect x="190" y="78" width="17" height="5" fill="#1e40af"/><path d="M174 132 l12 -36 v-10 h34 v10 l12 36z" fill="#fff" fill-opacity=".5" stroke="#d99"/><path d="M177 130 l8 -24 h36 l8 24z" fill="#f2a6c8" fill-opacity=".8"/></svg>',
    do45: '<svg viewBox="0 0 320 138" aria-hidden="true"><rect width="320" height="138" fill="#eaf3ff"/><rect x="40" y="34" width="44" height="86" rx="10" fill="#5a3a1e" opacity=".6"/><rect x="44" y="60" width="36" height="56" rx="6" fill="#d9a43a" opacity=".8"/><rect x="44" y="100" width="36" height="16" rx="4" fill="#8a5a2b"/><rect x="54" y="22" width="16" height="12" fill="#3a2a1c"/><rect x="194" y="6" width="9" height="70" fill="#fff" stroke="#99a"/><rect x="195" y="26" width="7" height="50" fill="#e3f2ff"/><rect x="190" y="78" width="17" height="5" fill="#1e40af"/><path d="M174 132 l12 -36 v-10 h34 v10 l12 36z" fill="#fff" fill-opacity=".5" stroke="#99a"/><path d="M177 130 l8 -24 h36 l8 24z" fill="#1b2a6e" fill-opacity=".85"/></svg>',
    press24: '<svg viewBox="0 0 320 138" aria-hidden="true"><rect width="320" height="138" fill="#f0ecff"/><path d="M70 40 h80 v80 h-80z" fill="#cfe6ff" fill-opacity=".6" stroke="#9aa"/><circle cx="108" cy="86" r="22" fill="#fff" fill-opacity=".55" stroke="#7a8cc9" stroke-width="2"/><rect x="104" y="30" width="8" height="38" fill="#fff" stroke="#7a8cc9"/><path d="M108 30 C110 14 170 12 206 26" fill="none" stroke="#7a8cc9" stroke-width="2.5"/><circle cx="230" cy="44" r="30" fill="#fbfbf7" stroke="#2b3038" stroke-width="6"/><line x1="230" y1="44" x2="250" y2="30" stroke="#c81e1e" stroke-width="3"/><path d="M100 132 l8 -16 l8 16z" fill="#5a8dff" opacity=".85"/></svg>',
    mix25: '<svg viewBox="0 0 320 138" aria-hidden="true"><rect width="320" height="138" fill="#fdf0e4"/><path d="M60 50 h60 v70 h-60z" fill="#cfe6ff" fill-opacity=".55" stroke="#aab"/><rect x="80" y="20" width="18" height="90" rx="9" fill="#fff" fill-opacity=".6" stroke="#99a"/><g fill="#6f7680"><circle cx="85" cy="100" r="4"/><circle cx="93" cy="96" r="4"/><circle cx="88" cy="90" r="4"/><circle cx="92" cy="104" r="4"/></g><path d="M196 54 h56 v64 h-56z" fill="#d08a57"/><path d="M200 70 h48 v46 h-48z" fill="#a9d6ff" opacity=".85"/><rect x="234" y="24" width="5" height="80" fill="#fff" stroke="#c33"/><rect x="235" y="64" width="3" height="40" fill="#d62828"/><path d="M150 70 q20 -26 40 -6" fill="none" stroke="#666" stroke-width="2" stroke-dasharray="4 4"/></svg>',
    cool26: '<svg viewBox="0 0 320 138" aria-hidden="true"><rect width="320" height="138" fill="#e6f4ff"/><line x1="40" y1="20" x2="40" y2="120" stroke="#333" stroke-width="2"/><line x1="40" y1="120" x2="290" y2="120" stroke="#333" stroke-width="2"/><path d="M42 30 C90 70 160 96 286 108" fill="none" stroke="#1c7ed6" stroke-width="4"/><path d="M42 30 C70 74 110 98 200 112" fill="none" stroke="#e8590c" stroke-width="4"/><circle cx="262" cy="36" r="20" fill="none" stroke="#4c8bf5" stroke-width="4"/><path d="M262 36 l14 -6 M262 36 l-6 14 M262 36 l-14 6 M262 36 l6 -14" stroke="#4c8bf5" stroke-width="5"/></svg>',
    ice27: '<svg viewBox="0 0 320 138" aria-hidden="true"><rect width="320" height="138" fill="#e9fbff"/><path d="M110 40 h90 v84 h-90z" fill="#d08a57"/><path d="M116 62 h78 v60 h-78z" fill="#a9d6ff" opacity=".9"/><rect x="134" y="58" width="16" height="14" rx="3" fill="#f2fbff" stroke="#9bd" transform="rotate(14 142 65)"/><rect x="160" y="62" width="14" height="12" rx="3" fill="#f2fbff" stroke="#9bd"/><rect x="178" y="14" width="5" height="90" fill="#fff" stroke="#c33"/><rect x="179" y="70" width="3" height="34" fill="#d62828"/><g fill="#f2fbff" stroke="#9bd"><rect x="230" y="96" width="18" height="16" rx="3"/><rect x="252" y="100" width="16" height="14" rx="3"/><rect x="240" y="80" width="16" height="14" rx="3"/></g></svg>',
    ksp37: '<svg viewBox="0 0 320 138" aria-hidden="true"><rect width="320" height="138" fill="#f3f6ec"/><path d="M60 40 h70 v80 h-70z" fill="#eef4ff" fill-opacity=".7" stroke="#aab"/><path d="M62 104 h66 v14 h-66z" fill="#f4f4ee"/><g fill="#fff"><circle cx="76" cy="110" r="3"/><circle cx="96" cy="112" r="3"/><circle cx="114" cy="109" r="3"/></g><rect x="200" y="6" width="9" height="70" fill="#fff" stroke="#99a"/><rect x="201" y="26" width="7" height="50" fill="#e3f2ff"/><rect x="196" y="78" width="17" height="5" fill="#1e40af"/><path d="M180 132 l12 -36 v-10 h34 v10 l12 36z" fill="#fff" fill-opacity=".5" stroke="#d99"/><path d="M183 130 l8 -24 h36 l8 24z" fill="#e0469a" fill-opacity=".7"/></svg>',
    kd38: '<svg viewBox="0 0 320 138" aria-hidden="true"><rect width="320" height="138" fill="#fff7e6"/><path d="M130 12 h60 l-6 70 l-20 18 v30 h-8 v-30 l-20 -18z" fill="#fff" fill-opacity=".55" stroke="#b9a06a" stroke-width="2"/><path d="M134 30 h52 l-2 22 h-48z" fill="#f2d48a" opacity=".85"/><path d="M136 52 h48 l-3 30 l-19 16 l-19 -16z" fill="#bfe1ff" opacity=".85"/><line x1="134" y1="52" x2="186" y2="52" stroke="#8a6d2a" stroke-width="1.5"/><rect x="152" y="104" width="16" height="5" fill="#1e40af"/></svg>',
    metal39: '<svg viewBox="0 0 320 138" aria-hidden="true"><rect width="320" height="138" fill="#e8f2ff"/><g stroke="#9aa" fill="#fff" fill-opacity=".6"><path d="M40 20 h18 v86 a9 9 0 0 1 -18 0z"/><path d="M80 20 h18 v86 a9 9 0 0 1 -18 0z"/><path d="M120 20 h18 v86 a9 9 0 0 1 -18 0z"/><path d="M160 20 h18 v86 a9 9 0 0 1 -18 0z"/><path d="M200 20 h18 v86 a9 9 0 0 1 -18 0z"/><path d="M240 20 h18 v86 a9 9 0 0 1 -18 0z"/></g><path d="M41 60 h16 v46 a8 8 0 0 1 -16 0z" fill="#e8eef5"/><path d="M81 60 h16 v46 a8 8 0 0 1 -16 0z" fill="#d6ead2"/><path d="M121 60 h16 v46 a8 8 0 0 1 -16 0z" fill="#6aa7e8"/><path d="M161 60 h16 v46 a8 8 0 0 1 -16 0z" fill="#eef1f4"/><path d="M201 60 h16 v46 a8 8 0 0 1 -16 0z" fill="#eef1f4"/><path d="M241 60 h16 v46 a8 8 0 0 1 -16 0z" fill="#eef1f4"/><rect x="126" y="70" width="6" height="34" fill="#b4542f"/><rect x="46" y="70" width="6" height="34" fill="#8d96a3"/></svg>',
    agcl40: '<svg viewBox="0 0 320 138" aria-hidden="true"><rect width="320" height="138" fill="#f1f1f4"/><path d="M80 60 h120 v66 h-120z" fill="#dff0ff" fill-opacity=".7" stroke="#99a"/><rect x="112" y="24" width="5" height="90" fill="#cfd4da"/><rect x="112" y="80" width="5" height="34" fill="#7a5a48"/><rect x="164" y="24" width="7" height="90" fill="#333"/><g fill="#fff"><circle cx="160" cy="100" r="2.5"/><circle cx="174" cy="92" r="2"/><circle cx="166" cy="84" r="2.5"/></g><rect x="220" y="20" width="70" height="44" rx="6" fill="#2b3038"/><text x="255" y="48" fill="#7cfc9a" font-size="16" font-family="monospace" text-anchor="middle">2.0 V</text><path d="M114 24 C114 6 230 6 236 20" fill="none" stroke="#d62828" stroke-width="2.5"/><path d="M168 24 C168 12 270 10 276 20" fill="none" stroke="#222" stroke-width="2.5"/></svg>',
    lens211: '<svg viewBox="0 0 320 138" aria-hidden="true"><rect width="320" height="138" fill="#e3f6ff"/><rect x="0" y="112" width="320" height="26" fill="#d6b48a"/><line x1="10" y1="70" x2="310" y2="70" stroke="#7aa" stroke-dasharray="4 4"/><ellipse cx="150" cy="70" rx="7" ry="30" fill="#cfeeff" stroke="#5a9bd5" stroke-width="2"/><line x1="80" y1="70" x2="80" y2="104" stroke="#555" stroke-width="2"/><circle cx="80" cy="104" r="4" fill="#e11d48"/><line x1="230" y1="70" x2="230" y2="30" stroke="#999" stroke-width="2"/><circle cx="230" cy="30" r="4" fill="#e11d48" opacity=".7"/><line x1="232" y1="70" x2="232" y2="104" stroke="#555" stroke-width="2"/><circle cx="232" cy="104" r="4" fill="#2563eb"/></svg>',
    lens212: '<svg viewBox="0 0 320 138" aria-hidden="true"><rect width="320" height="138" fill="#e9ecff"/><rect x="0" y="112" width="320" height="26" fill="#d6b48a"/><line x1="10" y1="62" x2="310" y2="62" stroke="#88a" stroke-dasharray="4 4"/><path d="M144 32 Q152 62 144 92 L160 92 Q152 62 160 32 Z" fill="#dfe6ff" stroke="#6b7bd5" stroke-width="2"/><line x1="70" y1="62" x2="70" y2="24" stroke="#555" stroke-width="2"/><circle cx="70" cy="24" r="4" fill="#e11d48"/><rect x="190" y="64" width="5" height="48" fill="#c9d3dc" stroke="#889"/><line x1="250" y1="62" x2="250" y2="100" stroke="#555" stroke-width="2"/><circle cx="250" cy="100" r="4" fill="#2563eb"/></svg>',
    quill22: '<svg viewBox="0 0 320 138" aria-hidden="true"><rect width="320" height="138" fill="#eef2f5"/><rect x="0" y="118" width="320" height="20" fill="#cdd5dc"/><g transform="rotate(-24 40 116)"><rect x="40" y="108" width="250" height="12" fill="#efe6cc"/><rect x="40" y="104" width="250" height="5" fill="#fff" stroke="#9ab" /><rect x="40" y="105" width="100" height="3" fill="#bfe3ff"/><rect x="140" y="104.5" width="26" height="4" fill="#c9ced6"/></g><rect x="268" y="10" width="6" height="108" fill="#555"/></svg>',
    charles23: '<svg viewBox="0 0 320 138" aria-hidden="true"><rect width="320" height="138" fill="#fff0e6"/><path d="M118 12 h84 v96 h-84z" fill="#fff" fill-opacity=".5" stroke="#d9a07a" stroke-width="2"/><path d="M120 28 h80 v78 h-80z" fill="#cfeaff" fill-opacity=".7"/><rect x="150" y="18" width="5" height="86" fill="#efe6cc"/><rect x="156" y="70" width="3" height="32" fill="#bfe3ff"/><rect x="156" y="62" width="3" height="8" fill="#b0b5bd"/><rect x="170" y="18" width="4" height="86" fill="#fff" stroke="#c33"/><rect x="171" y="60" width="2" height="44" fill="#d62828"/><path d="M150 132 l10 -20 l10 20z" fill="#5a8dff" opacity=".8"/></svg>',
    eq33: '<svg viewBox="0 0 320 138" aria-hidden="true"><rect width="320" height="138" fill="#ffe9e3"/><path d="M90 24 h18 v80 a9 9 0 0 1 -18 0z" fill="#fff" fill-opacity=".5" stroke="#c99" stroke-width="1.5"/><path d="M91 60 h16 v44 a8 8 0 0 1 -16 0z" fill="#f0913a"/><path d="M128 24 h18 v80 a9 9 0 0 1 -18 0z" fill="#fff" fill-opacity=".5" stroke="#c99" stroke-width="1.5"/><path d="M129 60 h16 v44 a8 8 0 0 1 -16 0z" fill="#f2df9c"/><path d="M166 24 h18 v80 a9 9 0 0 1 -18 0z" fill="#fff" fill-opacity=".5" stroke="#c99" stroke-width="1.5"/><path d="M167 60 h16 v44 a8 8 0 0 1 -16 0z" fill="#a3101b"/><path d="M204 24 h18 v80 a9 9 0 0 1 -18 0z" fill="#fff" fill-opacity=".5" stroke="#c99" stroke-width="1.5"/><path d="M205 60 h16 v44 a8 8 0 0 1 -16 0z" fill="#a3101b"/></svg>',
    no2_34: '<svg viewBox="0 0 320 138" aria-hidden="true"><rect width="320" height="138" fill="#fbeee2"/><path d="M60 48 h56 v62 a6 6 0 0 1 -6 6 h-44 a6 6 0 0 1 -6 -6z" fill="#d6f0ff" fill-opacity=".55" stroke="#bbb"/><path d="M80 20 h16 v80 a8 8 0 0 1 -16 0z" fill="#d9b9a0" stroke="#999"/><path d="M140 48 h56 v62 a6 6 0 0 1 -6 6 h-44 a6 6 0 0 1 -6 -6z" fill="#e2f2ff" fill-opacity=".55" stroke="#bbb"/><path d="M160 20 h16 v80 a8 8 0 0 1 -16 0z" fill="#a8603a" stroke="#999"/><path d="M220 48 h56 v62 a6 6 0 0 1 -6 6 h-44 a6 6 0 0 1 -6 -6z" fill="#ffe2cc" fill-opacity=".55" stroke="#bbb"/><path d="M240 20 h16 v80 a8 8 0 0 1 -16 0z" fill="#6a2a0c" stroke="#999"/></svg>',
    ph35: '<svg viewBox="0 0 320 138" aria-hidden="true"><rect width="320" height="138" fill="#eefbe9"/><path d="M52 22 h14 v84 a7 7 0 0 1 -14 0z" fill="#fff" fill-opacity=".6" stroke="#aaa"/><path d="M53 58 h12 v48 a6 6 0 0 1 -12 0z" fill="#57b947"/><path d="M80 22 h14 v84 a7 7 0 0 1 -14 0z" fill="#fff" fill-opacity=".6" stroke="#aaa"/><path d="M81 58 h12 v48 a6 6 0 0 1 -12 0z" fill="#1d8f8a"/><path d="M108 22 h14 v84 a7 7 0 0 1 -14 0z" fill="#fff" fill-opacity=".6" stroke="#aaa"/><path d="M109 58 h12 v48 a6 6 0 0 1 -12 0z" fill="#57b947"/><path d="M136 22 h14 v84 a7 7 0 0 1 -14 0z" fill="#fff" fill-opacity=".6" stroke="#aaa"/><path d="M137 58 h12 v48 a6 6 0 0 1 -12 0z" fill="#f6d32d"/><path d="M164 22 h14 v84 a7 7 0 0 1 -14 0z" fill="#fff" fill-opacity=".6" stroke="#aaa"/><path d="M165 58 h12 v48 a6 6 0 0 1 -12 0z" fill="#e8c22d"/><path d="M192 22 h14 v84 a7 7 0 0 1 -14 0z" fill="#fff" fill-opacity=".6" stroke="#aaa"/><path d="M193 58 h12 v48 a6 6 0 0 1 -12 0z" fill="#f77f27"/><path d="M220 22 h14 v84 a7 7 0 0 1 -14 0z" fill="#fff" fill-opacity=".6" stroke="#aaa"/><path d="M221 58 h12 v48 a6 6 0 0 1 -12 0z" fill="#8cc63f"/><path d="M248 22 h14 v84 a7 7 0 0 1 -14 0z" fill="#fff" fill-opacity=".6" stroke="#aaa"/><path d="M249 58 h12 v48 a6 6 0 0 1 -12 0z" fill="#7cc04a"/></svg>',
    tit36: '<svg viewBox="0 0 320 138" aria-hidden="true"><rect width="320" height="138" fill="#fff0f6"/><rect x="154" y="4" width="10" height="70" fill="#fff" stroke="#99a"/><rect x="155" y="26" width="8" height="48" fill="#e3f2ff"/><rect x="150" y="76" width="18" height="5" fill="#1e40af"/><path d="M130 132 l12 -36 v-10 h34 v10 l12 36z" fill="#fff" fill-opacity=".5" stroke="#d99"/><path d="M133 130 l8 -24 h36 l8 24z" fill="#e0469a" fill-opacity=".75"/></svg>',

    spec19: '<svg viewBox="0 0 320 138" aria-hidden="true"><defs><linearGradient id="pxc1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#efedff"/><stop offset="1" stop-color="#c7bfff"/></linearGradient></defs><rect width="320" height="138" fill="url(#pxc1)"/><ellipse cx="160" cy="102" rx="78" ry="22" fill="#2b2f38"/><ellipse cx="160" cy="96" rx="70" ry="18" fill="#d8d2c2"/><ellipse cx="160" cy="88" rx="26" ry="8" fill="#3a3f49"/><polygon points="150,82 172,72 172,90" fill="#e3f2ff" stroke="#6f96c9" stroke-width="1.5"/><rect x="40" y="76" width="90" height="12" rx="6" fill="#1d2027"/><rect x="186" y="56" width="90" height="12" rx="6" fill="#1d2027" transform="rotate(-24 186 62)"/><line x1="44" y1="82" x2="160" y2="80" stroke="#ffd166" stroke-width="2"/><line x1="160" y1="80" x2="268" y2="34" stroke="#ffd166" stroke-width="2"/><circle cx="30" cy="82" r="7" fill="#ffe7a1"/></svg>',
    spec20: '<svg viewBox="0 0 320 138" aria-hidden="true"><defs><linearGradient id="pxc2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff6e3"/><stop offset="1" stop-color="#ffd38a"/></linearGradient></defs><rect width="320" height="138" fill="url(#pxc2)"/><ellipse cx="160" cy="104" rx="78" ry="22" fill="#2b2f38"/><ellipse cx="160" cy="98" rx="70" ry="18" fill="#d8d2c2"/><polygon points="160,58 140,96 182,96" fill="#e3f2ff" fill-opacity=".85" stroke="#6f96c9" stroke-width="1.5"/><line x1="30" y1="74" x2="150" y2="78" stroke="#ff9f1c" stroke-width="2.4"/><polyline points="150,78 170,80 290,118" fill="none" stroke="#ff9f1c" stroke-width="2.4"/><line x1="170" y1="80" x2="290" y2="80" stroke="#555" stroke-dasharray="4 4"/><path d="M246 80 A 76 76 0 0 1 242 103" fill="none" stroke="#333" stroke-width="1.5"/><circle cx="24" cy="74" r="8" fill="#ffc23a"/></svg>',
    thio31: '<svg viewBox="0 0 320 138" aria-hidden="true"><defs><linearGradient id="pxc3" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffaf0"/><stop offset="1" stop-color="#f3df98"/></linearGradient></defs><rect width="320" height="138" fill="url(#pxc3)"/><rect x="96" y="96" width="128" height="30" fill="#fff" transform="skewX(-20)"/><path d="M132 102 L170 120 M170 102 L132 120" stroke="#111" stroke-width="5" opacity=".35"/><path d="M128 30 h64 v72 a6 6 0 0 1 -6 6 h-52 a6 6 0 0 1 -6 -6z" fill="#fff" fill-opacity=".45" stroke="#c9b26a" stroke-width="2"/><path d="M130 58 h60 v44 a4 4 0 0 1 -4 4 h-52 a4 4 0 0 1 -4 -4z" fill="#f2e7b3" fill-opacity=".92"/></svg>',
    clock32: '<svg viewBox="0 0 320 138" aria-hidden="true"><defs><linearGradient id="pxc4" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eef0ff"/><stop offset="1" stop-color="#b9c2ff"/></linearGradient></defs><rect width="320" height="138" fill="url(#pxc4)"/><path d="M84 40 h52 v66 a6 6 0 0 1 -6 6 h-40 a6 6 0 0 1 -6 -6z" fill="#fff" fill-opacity=".45" stroke="#8a93c9" stroke-width="2"/><path d="M86 70 h48 v36 a4 4 0 0 1 -4 4 h-40 a4 4 0 0 1 -4 -4z" fill="#f4e6a4" fill-opacity=".85"/><path d="M184 40 h52 v66 a6 6 0 0 1 -6 6 h-40 a6 6 0 0 1 -6 -6z" fill="#fff" fill-opacity=".45" stroke="#8a93c9" stroke-width="2"/><path d="M186 64 h48 v42 a4 4 0 0 1 -4 4 h-40 a4 4 0 0 1 -4 -4z" fill="#1d2b78" fill-opacity=".92"/><path d="M146 76 l22 0 m-8 -7 l8 7 -8 7" stroke="#334" stroke-width="3" fill="none"/></svg>',
    prism: '<svg viewBox="0 0 320 138" aria-hidden="true"><defs><linearGradient id="pxa1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e9f2ff"/><stop offset="1" stop-color="#bcd5ff"/></linearGradient><linearGradient id="pxa2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity=".95"/><stop offset="1" stop-color="#d7e9ff" stop-opacity=".55"/></linearGradient></defs><rect width="320" height="138" fill="url(#pxa1)"/><path d="M40 118 L280 118 L300 128 L20 128Z" fill="#fff" opacity=".7"/><path d="M160 26 L214 112 L106 112 Z" fill="url(#pxa2)" stroke="#6f9ad8" stroke-width="2" stroke-linejoin="round"/><path d="M128 76 L182 70 L176 112" fill="none" stroke="#ff4d6d" stroke-width="2.4" stroke-linecap="round"/><path d="M176 112 L198 132" stroke="#ff4d6d" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="4 4"/><circle cx="126" cy="76" r="5" fill="#e11d48"/><circle cx="204" cy="124" r="4.5" fill="#2563eb"/><circle cx="222" cy="136" r="4.5" fill="#16a34a"/></svg>',
    mgrate: '<svg viewBox="0 0 320 138" aria-hidden="true"><defs><linearGradient id="pxb1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e6fbf2"/><stop offset="1" stop-color="#b3e6cf"/></linearGradient></defs><rect width="320" height="138" fill="url(#pxb1)"/><rect x="146" y="4" width="10" height="44" fill="#64748b"/><rect x="128" y="34" width="46" height="8" rx="3" fill="#475569"/><path d="M142 14 h28 v84 h-28z" fill="#ffffff" fill-opacity=".55" stroke="#5aa58a" stroke-width="2"/><path d="M142 14 h28 v26 h-28z" fill="#ffffff" fill-opacity=".9"/><path d="M142 40 h28 v58 h-28z" fill="#bfe8ff" fill-opacity=".7"/><rect x="146" y="98" width="20" height="9" rx="2" fill="#7c2d12"/><rect x="154.5" y="96" width="3" height="30" fill="#94a3b8"/><rect x="153" y="72" width="6" height="22" fill="#cbd5e1"/><circle cx="152" cy="60" r="2.4" fill="#fff"/><circle cx="160" cy="52" r="1.8" fill="#fff"/><circle cx="156" cy="66" r="1.6" fill="#fff"/><line x1="140" y1="26" x2="172" y2="26" stroke="#0f172a" stroke-width="1.6"/><path d="M128 118 h56 v18 h-56z" fill="#ffffff" fill-opacity=".5" stroke="#5aa58a" stroke-width="2"/><path d="M130 126 h52 v9 h-52z" fill="#bfe8ff" fill-opacity=".7"/></svg>'
  };

  /* ============================================================
     Practicals page
     ============================================================ */
  let filter = "all", query = "";
  const numOf = p => (p.no.match(/[\d.]+/) || [""])[0];          // "පරීක්ෂණ අංක 21.1" -> "21.1"
  /** Search: a number finds the practical with that NIE number (24, 21.1; "2" shows 20–29), words search the titles. */
  function matches(p) {
    const q = query.trim().toLowerCase().replace(/^(no\.?|#|අංක)\s*/, "");
    if (!q) return true;
    if (/^\d+(\.\d*)?$/.test(q)) return numOf(p).startsWith(q);
    return (p.title + " " + p.en + " " + p.subj).toLowerCase().includes(q);
  }
  function cardsHtml() {
    const res = store.get("px-results", {});
    const shown = LIST.filter(p => (filter === "all" || p.subject === filter) && matches(p));
    if (!shown.length) return '<p class="px-none">“' + esc(query.trim()) + '” ට ගැළපෙන ප්‍රායෝගිකයක් නැත. පරීක්ෂණ අංකය (උදා. 24 හෝ 21.1) හෝ නමේ කොටසක් ටයිප් කරන්න.</p>';
    return shown.map(p => {
      const rows = (res[p.id] || []).length;
      return '<button type="button" class="px-card" data-open="' + p.id + '" style="--px-c1:' + p.c1 + '">' +
        '<div class="px-art">' + (ART[p.id] || "") + '<span class="px-sub">' + p.subj + '</span><span class="px-3d">3D</span></div>' +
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
      [["all", "සියල්ල"], ["physics", "භෞතික විද්‍යාව"], ["chemistry", "රසායන විද්‍යාව"]].map(f => '<button type="button" data-f="' + f[0] + '" aria-pressed="' + (filter === f[0]) + '">' + f[1] + "</button>").join("") + "</div>" +
      '<label class="px-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><input type="search" id="pxQ" inputmode="search" enterkeyhint="search" autocomplete="off" placeholder="පරීක්ෂණ අංකයෙන් සොයන්න (උදා. 24)" aria-label="පරීක්ෂණ අංකයෙන් හෝ නමෙන් සොයන්න" value="' + esc(query) + '"></label>' +
      '<div class="px-grid" id="pxGrid">' + cardsHtml() + "</div>" +
      '<p class="px-soon">තවත් ප්‍රායෝගික පරීක්ෂණ ඉක්මනින් එක් වේ.</p>';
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
    requestAnimationFrame(() => requestAnimationFrame(() => lab.classList.add("on")));
    if (!window.MorrowNative) { try { history.pushState({ px: id }, ""); } catch (e) {} }
    try {
      // a practical may need shared files too: load them in order, so each file's helpers exist before the next one runs
      await Promise.all([three(), [].concat(meta.file).reduce((p, f) => p.then(() => script(f)), Promise.resolve())]);
      if (token !== openToken) return;
      const def = defs[id];
      $("#pxGuide").innerHTML = '<div class="px-guide">' + def.guide() + "</div>";
      if (def.afterGuide) def.afterGuide($("#pxGuide"));
      await new Promise(r => setTimeout(r, 60));             // let the slide-in finish before heavy work
      if (token !== openToken) return;
      stage = new Stage($("#pxStage"));
      sim = def.build(makeCtx(def));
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
    document.documentElement.classList.remove("px-open");
    setTimeout(() => { if (!cur) { lab.hidden = true; $("#pxPane").innerHTML = ""; } }, 320);
    renderHome();
    if (!fromHistory && !window.MorrowNative && history.state && history.state.px) { try { history.back(); } catch (e) {} }
  }
  addEventListener("popstate", () => { if (cur) close(true); });
  /** Android back button (native-bridge.js asks first). */
  PX.back = () => { if (!cur) return false; if (view === "guide") { setView("lab"); return true; } close(); return true; };
  PX.isOpen = () => !!cur;
  PX.stage = () => stage;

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
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let renderer;
    try { renderer = new T.WebGLRenderer({ antialias: dpr < 2, alpha: true, powerPreference: "high-performance" }); }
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
    const envTex = pmrem.fromScene(env, 0.04).texture;
    scene.environment = envTex;
    env.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    pmrem.dispose();
    const key = new T.DirectionalLight(0xffffff, 1.1); key.position.set(-14, 30, 18); scene.add(key);
    scene.add(new T.HemisphereLight(0xffffff, 0x8a8f99, 0.55));

    const labelsEl = host.querySelector(".px-labels");
    const labels = [];
    const tickers = new Set();
    let needs = true, raf = 0, last = 0, alive = true, W = 1, H = 1;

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
        camera.lookAt(this.target);
      }
    };

    const st = {
      THREE: T, renderer, scene, camera, orbit, canvas, host,
      onTap: null,          // (ndc, event) => void
      onGrab: null,         // (ndc) => {move(ndc), up()} | null : lets a practical drag an object
      invalidate() { needs = true; schedule(); },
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
        l.text = t => { el.innerHTML = t; return l; };
        l.visible = v => { l.show = v; el.hidden = !v; st.invalidate(); return l; };
        l.remove = () => { el.remove(); const i = labels.indexOf(l); if (i >= 0) labels.splice(i, 1); };
        labels.push(l); st.invalidate();
        return l;
      },
      clearLabels() { labels.splice(0).forEach(l => l.el.remove()); },
      /** Narrow or widen the lens (1 = normal), e.g. for a close eye-level view. */
      setZoom(z) { st.zoom = z; resize(); },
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
      tickers.forEach(f => { try { f(dt); } catch (e) { console.error(e); tickers.delete(f); } });
      renderer.render(scene, camera);
      placeLabels();
      needs = false;
      if (tickers.size) schedule(); else last = 0;
    }
    const v3 = new T.Vector3();
    function placeLabels() {
      for (const l of labels) {
        if (!l.show) continue;
        v3.copy(l.pos).project(camera);
        const off = v3.z > 1 || v3.x < -1.2 || v3.x > 1.2 || v3.y < -1.2 || v3.y > 1.2;
        l.el.style.opacity = off ? "0" : "";
        if (!off) l.el.style.transform = "translate(" + ((v3.x + 1) / 2 * W).toFixed(1) + "px," + ((1 - v3.y) / 2 * H).toFixed(1) + "px) translate(-50%,-50%)";
      }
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
    let grab = null, downAt = null, moved = 0, pinch = null, lastTap = 0;
    canvas.addEventListener("pointerdown", e => {
      canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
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
        orbit.theta -= dx * 0.0065; orbit.phi -= dy * 0.0055; orbit.apply(); st.invalidate();
      } else if (pts.size === 2 && pinch) {
        const [a, b] = [...pts.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
        if (pinch.d > 0) orbit.dist *= pinch.d / Math.max(1, d);
        panBy(cx - pinch.cx, cy - pinch.cy);
        pinch = { d, cx, cy }; orbit.apply(); st.invalidate();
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
      if (pts.size === 0) downAt = null;
    };
    canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up);
    canvas.addEventListener("wheel", e => { if (!orbit.enabled) return; e.preventDefault(); orbit.dist *= Math.exp(e.deltaY * 0.0012); orbit.apply(); st.invalidate(); }, { passive: false });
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
