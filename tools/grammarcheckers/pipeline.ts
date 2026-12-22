import * as cg3 from "./.divvun-rt/cg3.ts";
import * as divvun from "./.divvun-rt/divvun.ts";
import * as hfst from "./.divvun-rt/hfst.ts";
import { Command, StringEntry } from "./.divvun-rt/mod.ts";
import * as spell from "./.divvun-rt/spell.ts";
import type { SpellerConfig } from "./.divvun-rt/divvun.ts";
import spellerBase from "../spellcheckers/config.json" with { type: "json" };

// The tuned speller config, imported live from tools/spellcheckers/config.json.
// Kept in the wire format the runtime deserializes: an override must use the
// same spelling as the key it replaces, or the spread keeps both and the
// runtime rejects the pair as a duplicate field.
const SPELLER_BASE = spellerBase;

// Where this pipeline departs from the tuned speller, and only there. The
// effective values are the same ones the hand-written copy this replaced set,
// so behaviour is unchanged; every field not named here now follows the tuned
// config as it is retuned.
//
// Deliberately not annotated with SpellerConfig: the bindings are regenerated
// by whichever divvun-runtime built the bundle, and annotating makes this
// literal fail on any builder whose bindings predate a field named here.
const spellcheckerConfig = {
    ...SPELLER_BASE,
    // Vektområde, meir enn for sjølvstendig stavekontroll - vi kan filtrera med
    // cg-reglar. Compare the base above before trusting that: the standalone
    // speller has since been retuned past this beam, so the reason given no
    // longer describes which of the two is wider. Needs evaluation.
    beam: 38.0,
    reweight: {             // Ekstra straffepoeng for endringar etter posisjon
        ...SPELLER_BASE.reweight,
        // Pre-existing values, predating the base's retuning. Needs evaluation.
        "start-penalty": 20.0,
        curve: undefined,   // the base curves the penalties; this does not
    },
    // Pre-existing: both left unset here, both set in the base. Needs evaluation.
    "search-budget": undefined,
    "word-split-weight": undefined,
};

export default function smeGramRelease(entry: StringEntry): Command {
  let x = hfst.tokenize("tokenize", entry, { model_path: "tokeniser-gramcheck-gt-desc.pmhfst" });
  x = divvun.blanktag("whitespace", x, { model_path: "analyser-gt-whitespace.hfst" });
  x = cg3.vislcg3("valency", x, { model_path: "valency.bin" });
  x = cg3.vislcg3("mwe-dis", x, { model_path: "mwe-dis.bin" });
  x = cg3.mwesplit("mwesplit", x);
  x = divvun.blanktag("errorwhitespace", x, { model_path: "analyser-gt-errorwhitespace.hfst" });
  x = divvun.cgspell("speller", x, {
    acc_model_path: "acceptor.default.hfst",
    err_model_path: "errmodel.default.dhfst",
    config: spellcheckerConfig as unknown as SpellerConfig,
  });
  x = cg3.vislcg3("postspell-valency", x, { model_path: "valency-postspell.bin" });
  x = cg3.vislcg3("grc-disamb", x, { model_path: "grc-disambiguator.bin" });
  x = cg3.vislcg3("spell-sugg-filtering", x, { model_path: "spellchecker.bin" });
  x = cg3.vislcg3("gramcheck", x, { model_path: "grammarchecker-release.bin" });
  return divvun.suggest("suggestions", x, { model_path: "generator-gramcheck-gt-norm.hfstol" });
}

export function smeGram(entry: StringEntry): Command {
  let x = hfst.tokenize("tokenize", entry, { model_path: "tokeniser-gramcheck-gt-desc.pmhfst" });
  x = divvun.blanktag("whitespace", x, { model_path: "analyser-gt-whitespace.hfst" });
  x = cg3.vislcg3("valency", x, { model_path: "valency.bin" });
  x = cg3.vislcg3("mwe-dis", x, { model_path: "mwe-dis.bin" });
  x = cg3.mwesplit("mwesplit", x);
  x = divvun.blanktag("errorwhitespace", x, { model_path: "analyser-gt-errorwhitespace.hfst" });
  x = divvun.cgspell("speller", x, {
    acc_model_path: "acceptor.default.hfst",
    err_model_path: "errmodel.default.dhfst",
    config: spellcheckerConfig as unknown as SpellerConfig,
  });
  x = cg3.vislcg3("postspell-valency", x, { model_path: "valency-postspell.bin" });
  x = cg3.vislcg3("grc-disamb", x, { model_path: "grc-disambiguator.bin" });
  x = cg3.vislcg3("spell-sugg-filtering", x, { model_path: "spellchecker.bin" });
  x = cg3.vislcg3("gramcheck", x, { model_path: "grammarchecker.bin" });
  return divvun.suggest("suggestions", x, { model_path: "generator-gramcheck-gt-norm.hfstol" });
}

/**
 * The speller on its own: each word of the text, whether it is correct, and
 * suggestions for it.
 */
export function speller(entry: StringEntry): Command {
  return spell.suggest("speller", entry, {
    lexicon_path: "acceptor.default.dhfst",
    mutator_path: "errmodel.default.dhfst",
    config: SPELLER_BASE as unknown as SpellerConfig,
  });
}

/**
 * Dev pipeline for testing with local models.
 */
export function localTest_dev(entry: StringEntry): Command {
  let x = hfst.tokenize("tokenize", entry, { model_path: "@./tokeniser-gramcheck-gt-desc.pmhfst" });
  x = divvun.blanktag("whitespace", x, { model_path: "@./analyser-gt-whitespace.hfst" });
  x = cg3.vislcg3("valency", x, { model_path: "@../../src/cg3/valency.cg3" });
  x = cg3.vislcg3("mwe-dis", x, { model_path: "@../tokenisers/mwe-dis.cg3" });
  x = cg3.mwesplit("mwesplit", x);
  x = divvun.blanktag("errorwhitespace", x, { model_path: "@./analyser-gt-errorwhitespace.hfst" });
  x = divvun.cgspell("speller", x, {
    acc_model_path: "@./acceptor.default.hfst",
    err_model_path: "@./errmodel.default.dhfst",
    config: spellcheckerConfig as unknown as SpellerConfig,
  });
  x = cg3.vislcg3("postspell-valency", x, { model_path: "@./valency-postspell.cg3" });
  x = cg3.vislcg3("grc-disamb", x, { model_path: "@./grc-disambiguator.cg3" });
  x = cg3.vislcg3("spell-sugg-filtering", x, { model_path: "@./spellchecker.cg3" });
  x = cg3.vislcg3("gramcheck", x, { model_path: "@./grammarchecker.cg3" });
  return divvun.suggest("suggestions", x, { model_path: "@./generator-gramcheck-gt-norm.hfstol" });
}

/**
 * Dev pipeline for testing with local models, with tracing.
 */
export function localTestTrace_dev(entry: StringEntry): Command {
  let x = hfst.tokenize("tokenize", entry, { model_path: "@./tokeniser-gramcheck-gt-desc.pmhfst" });
  x = divvun.blanktag("whitespace", x, { model_path: "@./analyser-gt-whitespace.hfst" });
  x = cg3.vislcg3("valency", x, { model_path: "@../../src/cg3/valency.cg3", config: { trace: true } });
  x = cg3.vislcg3("mwe-dis", x, { model_path: "@../tokenisers/mwe-dis.cg3", config: { trace: true } });
  x = cg3.mwesplit("mwesplit", x);
  x = divvun.blanktag("errorwhitespace", x, { model_path: "@./analyser-gt-errorwhitespace.hfst" });
  x = divvun.cgspell("speller", x, {
    acc_model_path: "@./acceptor.default.hfst",
    err_model_path: "@./errmodel.default.dhfst",
    config: spellcheckerConfig as unknown as SpellerConfig,
  });
  x = cg3.vislcg3("postspell-valency", x, { model_path: "@./valency-postspell.cg3", config: { trace: true } });
  x = cg3.vislcg3("grc-disamb", x, { model_path: "@./grc-disambiguator.cg3", config: { trace: true } });
  x = cg3.vislcg3("spell-sugg-filtering", x, { model_path: "@./spellchecker.cg3", config: { trace: true } });
  x = cg3.vislcg3("gramcheck", x, { model_path: "@./grammarchecker.cg3", config: { trace: true } });
  return divvun.suggest("suggestions", x, { model_path: "@./generator-gramcheck-gt-norm.hfstol" });
}
