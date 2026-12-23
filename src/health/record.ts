/** The wall of the second act: what a file knows. Nobody's, and none of it
 *  about who they are. */
export const RECORD: ReadonlyArray<readonly [string, string]> = ([
  ["Blood type", "O+"], ["Height", "171 cm"], ["Weight", "68.4 kg"], ["Allergies", "Penicillin"], ["Pulse", "72"],
  ["Blood pressure", "118 / 76"], ["Tetanus", "2019"], ["Left eye", "6 / 9"], ["Right eye", "6 / 6"], ["Smoker", "No"],
  ["Referral", "On file"], ["Date of birth", "On file"], ["Postcode", "On file"], ["Next of kin", "On file"],
  ["Cholesterol", "4.8"], ["Ferritin", "61"], ["Vitamin D", "58"], ["TSH", "2.1"], ["HbA1c", "34"], ["Sodium", "139"],
  ["Potassium", "4.2"], ["Creatinine", "74"], ["Platelets", "251"], ["Haemoglobin", "138"], ["White cells", "6.1"],
  ["Appendix", "Removed"], ["Wisdom teeth", "Two"], ["Fractures", "Left wrist"], ["Last visit", "11 minutes"],
  ["Medicare number", "On file"], ["Seen by", "Various"], ["Follow up", "Six weeks"], ["Form", "Page 3 of 7"],
  ["Preferred name", "Blank"], ["Notes", "None"], ["Temperature", "36.7"], ["Oxygen", "98 %"], ["Reflexes", "Normal"],
] as const).flatMap((row, _, rows) => [row, rows[(rows.indexOf(row) * 7 + 11) % rows.length], rows[(rows.indexOf(row) * 11 + 5) % rows.length]]);
