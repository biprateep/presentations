// Scenes for NeurIPS ML4PS 2026 talk (house light theme).
// Units: 14.22 x 8 frame, origin at slide centre, y up; 1 unit = 135 px.
// On content slides (with .slide-title), keep all scene mobjects at y <= 2.5
// and inside x in [-6.75, 6.75], y in [-3.35, 2.45].
// Thin async function wrappers ensure check_scenes.py sees an
// `export async function` matching every `data-scene` in index.html.
import { cover as buildCover } from "./scenes/slide01_cover.js?v=20261211142623";
import { whyDistances as buildWhyDistances } from "./scenes/slide02_distances.js?v=20261211142623";
import { cosmologicalRedshift as buildCosmologicalRedshift } from "./scenes/slide03_redshift.js?v=20261211142623";
import { spectroscopy as buildSpectroscopy } from "./scenes/slide04_spectroscopy.js?v=20261211142623";
import { whatIsPhotoZ as buildWhatIsPhotoZ } from "./scenes/slide05_photoz.js?v=20261211142623";
import { upcomingSurveys as buildUpcomingSurveys } from "./scenes/slide05b_surveys.js?v=20261211142623";
import { pdfsAndBias as buildPdfsAndBias } from "./scenes/slide06_pdfs_bias.js?v=20261211142623";
import { nextWordTables as buildNextWordTables } from "./scenes/slide07_nextword.js?v=20261211142623";
import { syntheticWorlds as buildSyntheticWorlds } from "./scenes/slide08_synthetic.js?v=20261211142623";
import { fewerFunctions as buildFewerFunctions } from "./scenes/slide09_functions.js?v=20261211142623";
import { experimentSetup as buildExperimentSetup } from "./scenes/slide11_experiment.js?v=20261211142623";
import { resultsRepresentative as buildResultsRepresentative } from "./scenes/slide11_res_rep.js?v=20261211142623";
import { resultsSelectionBias as buildResultsSelectionBias } from "./scenes/slide12_res_bias.js?v=20261211142623";
import { resultsInContextCal as buildResultsInContextCal } from "./scenes/slide13_res_cal.js?v=20261211142623";
import { lazyPackage as buildLazyPackage } from "./scenes/slide14_lazy.js?v=20261211142623";
import { multimodalFuture as buildMultimodalFuture } from "./scenes/slide15_multimodal.js?v=20261211142623";
import { lazyMultimodal as buildLazyMultimodal } from "./scenes/slide16_lazy_multimodal.js?v=20261211142623";
import { acknowledgements as buildAcknowledgements } from "./scenes/slide17_acks.js?v=20261211142623";
import { summaryAnimated as buildSummaryAnimated } from "./scenes/slide18_summary.js?v=20261211142623";

// Slide 1: Cover Visual Motif
export async function cover(s) {
  await buildCover(s);
}

// Slide 2: Why Do We Need Galaxy Distances?
export async function whyDistances(s) {
  await buildWhyDistances(s);
}

// Slide 3: Redshift Is a Proxy for Distance
export async function cosmologicalRedshift(s) {
  await buildCosmologicalRedshift(s);
}

// Slide 4: Measuring Redshift with Spectroscopy
export async function spectroscopy(s) {
  await buildSpectroscopy(s);
}

// Slide 5: Redshifts from Images: Photometric Redshift*
export async function whatIsPhotoZ(s) {
  await buildWhatIsPhotoZ(s);
}

// Slide 6: Upcoming Surveys Rely on Photo-z's
export async function upcomingSurveys(s) {
  await buildUpcomingSurveys(s);
}

// Slide 7: Challenges: Degeneracies and Bias
export async function pdfsAndBias(s) {
  await buildPdfsAndBias(s);
}

// Slide 8: Next-“Word” Prediction on Tables
export async function nextWordTables(s) {
  await buildNextWordTables(s);
}

// Slide 9: Training on Synthetic Tables
export async function syntheticWorlds(s) {
  await buildSyntheticWorlds(s);
}

// Slide 10: TFMs: A Prior Over Function Space
export async function fewerFunctions(s) {
  await buildFewerFunctions(s);
}

// Slide 11: Controlled Experiment: LSST DESC DC1
export async function experimentSetup(s) {
  await buildExperimentSetup(s);
}

// Slide 12: Results: 40× Sample Efficiency
export async function resultsRepresentative(s) {
  await buildResultsRepresentative(s);
}

// Slide 13: Results: Under Selection Bias
export async function resultsSelectionBias(s) {
  await buildResultsSelectionBias(s);
}

// Slide 14: Results: In-Context Calibration
export async function resultsInContextCal(s) {
  await buildResultsInContextCal(s);
}

// Slide 15: One API for Every TFM: LAZY
export async function lazyPackage(s) {
  await buildLazyPackage(s);
}

// Slide 16: The Future: Multimodal TFMs
export async function multimodalFuture(s) {
  await buildMultimodalFuture(s);
}

// Slide 17: Experimental Multimodal Support in LAZY
export async function lazyMultimodal(s) {
  await buildLazyMultimodal(s);
}

// Slide 18: Acknowledgements Accent Scene
export async function acknowledgements(s) {
  await buildAcknowledgements(s);
}

// Slide 19: Animated Summary
export async function summaryAnimated(s) {
  await buildSummaryAnimated(s);
}
