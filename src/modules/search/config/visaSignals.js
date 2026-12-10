export const NEG = [/no (visa )?sponsorship/, /not (be )?(able|eligible|offer|provide)[^.]{0,40}sponsor/,
  /(do(es)? not|don't|cannot|can't|won't|will not)[^.]{0,40}sponsor/, /without (the need for )?(visa )?sponsorship/,
  /must (already )?(have|hold)[^.]{0,40}(right to work|work permit|work authori|work visa)/,
  /sponsorship (is )?not (available|offered|provided)/, /(sponsorship|visa|transfer)[^.]{0,50}(is |are )?not possible/,
  /(valid|existing|current) (work )?(visa|permit|authori[sz]ation)/, /must be (a )?(citizen|resident|permanent resident)/,
  /relocation provided\s*:?\s*(none|no)\b/, /no relocation/,
  /(does not|do not|doesn't|don't|will not|cannot)\s+(provide|offer|include)[^.]{0,30}relocation/,
  /(eligible|authori[sz]ed|legally entitled) to work in (the )?(uk|united kingdom|germany|netherlands|eu|japan|singapore|korea|malaysia|saudi|qatar|canada|australia|new zealand|ireland|united states|usa|switzerland|sweden)/];
export const STRONG = [/visa sponsorship/, /sponsor(ing|ship)? (a |your |the )?(work )?visa/, /we (can |will |do |also )?sponsor/,
  /sponsorship (is )?(available|offered|provided|support)/, /blue card/, /skilled worker visa/,
  /(provide|offer|arrange|handle|support)[^.]{0,30}visa/, /visa (support|assistance|and relocation|& relocation)/,
  /(immigration|visa) (support|sponsorship|assistance)/, /work permit (support|sponsorship|provided|assistance)/,
  /employment visa/, /30% ruling/, /highly skilled migrant|kennismigrant/, /relocation and visa|visa and relocation/,
  /employment pass/, /\be-?7 visa|\bd-?10 visa/, /\biqama\b/];
export const WEAK = [/relocation (package|support|assistance|bonus|allowance|budget|benefit)s?/, /relocation (is )?(provided|offered|available|covered)/];
export const NATIONALS = /uae national|emirati|emiratisation|saudi national|saudization|saudisation|saudi citizen|qatari national|qatarization|nationals? only|citizens? only/i;
export const LANG = /(fluent|business[- ]level|native|proficien\w*|advanced|jlpt|n1|n2)[^.]{0,40}(japanese|korean|mandarin|chinese|thai|vietnamese|bahasa|german)|(japanese|korean|mandarin|chinese|thai|vietnamese|german)[^.]{0,40}(fluent|business|native|proficien\w*|n1|n2|required|speaker)|\bjlpt\b/i;
export const SKIP_COMPANIES = ["relocate.me", "jobgether", "talent.com"];
export const COUNTRIES = [["Japan", "Japan"], ["Singapore", "Singapore"], ["South Korea", "South Korea"], ["Korea", "South Korea"],
  ["Malaysia", "Malaysia"], ["Taiwan", "Taiwan"], ["Hong Kong", "Hong Kong"], ["Thailand", "Thailand"], ["Vietnam", "Vietnam"],
  ["Saudi", "Saudi Arabia"], ["Qatar", "Qatar"], ["United Arab Emirates", "UAE"], ["Dubai", "UAE"], ["Abu Dhabi", "UAE"],
  ["United Kingdom", "UK"], ["London", "UK"], ["Germany", "Germany"], ["Berlin", "Germany"], ["Munich", "Germany"],
  ["Netherlands", "Netherlands"], ["Amsterdam", "Netherlands"],
  ["Ireland", "Ireland"], ["Dublin", "Ireland"], ["Sweden", "Sweden"], ["Switzerland", "Switzerland"], ["Zurich", "Switzerland"],
  ["Spain", "Spain"], ["Portugal", "Portugal"], ["Poland", "Poland"], ["Kuwait", "Kuwait"], ["Bahrain", "Bahrain"], ["Oman", "Oman"],
  ["Canada", "Canada"], ["Toronto", "Canada"], ["United States", "USA"], ["Australia", "Australia"], ["Sydney", "Australia"],
  ["New Zealand", "New Zealand"], ["South Africa", "South Africa"], ["Kenya", "Kenya"], ["Morocco", "Morocco"]];
