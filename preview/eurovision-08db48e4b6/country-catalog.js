// Country names and unchanged flag assets: flag-icons 7.6.0 country.json (MIT).
// Source: https://www.npmjs.com/package/flag-icons/v/7.6.0
// Includes 249 ISO countries/territories and Kosovo (non-ISO xk).
// Existing 2016 country names and performance metadata come from data.js.
// Default finalist running order and voter order remain in data.js.
(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.ESCCountryCatalog=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const countries = [
  {
    "id": "af",
    "name": "Afghanistan",
    "iso": true
  },
  {
    "id": "ax",
    "name": "Aland Islands",
    "iso": true
  },
  {
    "id": "al",
    "name": "Albania",
    "iso": true
  },
  {
    "id": "dz",
    "name": "Algeria",
    "iso": true
  },
  {
    "id": "as",
    "name": "American Samoa",
    "iso": true
  },
  {
    "id": "ad",
    "name": "Andorra",
    "iso": true
  },
  {
    "id": "ao",
    "name": "Angola",
    "iso": true
  },
  {
    "id": "ai",
    "name": "Anguilla",
    "iso": true
  },
  {
    "id": "aq",
    "name": "Antarctica",
    "iso": true
  },
  {
    "id": "ag",
    "name": "Antigua and Barbuda",
    "iso": true
  },
  {
    "id": "ar",
    "name": "Argentina",
    "iso": true
  },
  {
    "id": "am",
    "name": "Armenia",
    "iso": true,
    "artist": "Iveta Mukuchyan",
    "song": "LoveWave",
    "runningOrder": 26,
    "finalPlace": 7,
    "total": 249,
    "jury": 115,
    "televote": 134,
    "televotePlace": 7,
    "juryPlace": 10
  },
  {
    "id": "aw",
    "name": "Aruba",
    "iso": true
  },
  {
    "id": "au",
    "name": "Australia",
    "iso": true,
    "artist": "Dami Im",
    "song": "Sound of Silence",
    "runningOrder": 13,
    "finalPlace": 2,
    "total": 511,
    "jury": 320,
    "televote": 191,
    "juryPlace": 1,
    "televotePlace": 4
  },
  {
    "id": "at",
    "name": "Austria",
    "iso": true,
    "artist": "Zoë",
    "song": "Loin d'ici",
    "runningOrder": 24,
    "finalPlace": 13,
    "total": 151,
    "jury": 31,
    "televote": 120,
    "televotePlace": 8,
    "juryPlace": 24
  },
  {
    "id": "az",
    "name": "Azerbaijan",
    "iso": true,
    "artist": "Samra",
    "song": "Miracle",
    "runningOrder": 4,
    "finalPlace": 17,
    "total": 117,
    "jury": 44,
    "televote": 73,
    "televotePlace": 12,
    "juryPlace": 19
  },
  {
    "id": "bs",
    "name": "Bahamas",
    "iso": true
  },
  {
    "id": "bh",
    "name": "Bahrain",
    "iso": true
  },
  {
    "id": "bd",
    "name": "Bangladesh",
    "iso": true
  },
  {
    "id": "bb",
    "name": "Barbados",
    "iso": true
  },
  {
    "id": "by",
    "name": "Belarus",
    "iso": true
  },
  {
    "id": "be",
    "name": "Belgium",
    "iso": true,
    "artist": "Laura Tesoro",
    "song": "What's the Pressure",
    "runningOrder": 1,
    "finalPlace": 10,
    "total": 181,
    "jury": 130,
    "televote": 51,
    "juryPlace": 6,
    "televotePlace": 16
  },
  {
    "id": "bz",
    "name": "Belize",
    "iso": true
  },
  {
    "id": "bj",
    "name": "Benin",
    "iso": true
  },
  {
    "id": "bm",
    "name": "Bermuda",
    "iso": true
  },
  {
    "id": "bt",
    "name": "Bhutan",
    "iso": true
  },
  {
    "id": "bo",
    "name": "Bolivia",
    "iso": true
  },
  {
    "id": "bq",
    "name": "Bonaire, Sint Eustatius and Saba",
    "iso": true
  },
  {
    "id": "ba",
    "name": "Bosnia and Herzegovina",
    "iso": true
  },
  {
    "id": "bw",
    "name": "Botswana",
    "iso": true
  },
  {
    "id": "bv",
    "name": "Bouvet Island",
    "iso": true
  },
  {
    "id": "br",
    "name": "Brazil",
    "iso": true
  },
  {
    "id": "io",
    "name": "British Indian Ocean Territory",
    "iso": true
  },
  {
    "id": "bn",
    "name": "Brunei Darussalam",
    "iso": true
  },
  {
    "id": "bg",
    "name": "Bulgaria",
    "iso": true,
    "artist": "Poli Genova",
    "song": "If Love Was a Crime",
    "runningOrder": 8,
    "finalPlace": 4,
    "total": 307,
    "jury": 127,
    "televote": 180,
    "televotePlace": 5,
    "juryPlace": 7
  },
  {
    "id": "bf",
    "name": "Burkina Faso",
    "iso": true
  },
  {
    "id": "bi",
    "name": "Burundi",
    "iso": true
  },
  {
    "id": "cv",
    "name": "Cabo Verde",
    "iso": true
  },
  {
    "id": "kh",
    "name": "Cambodia",
    "iso": true
  },
  {
    "id": "cm",
    "name": "Cameroon",
    "iso": true
  },
  {
    "id": "ca",
    "name": "Canada",
    "iso": true
  },
  {
    "id": "ky",
    "name": "Cayman Islands",
    "iso": true
  },
  {
    "id": "cf",
    "name": "Central African Republic",
    "iso": true
  },
  {
    "id": "td",
    "name": "Chad",
    "iso": true
  },
  {
    "id": "cl",
    "name": "Chile",
    "iso": true
  },
  {
    "id": "cn",
    "name": "China",
    "iso": true
  },
  {
    "id": "cx",
    "name": "Christmas Island",
    "iso": true
  },
  {
    "id": "cc",
    "name": "Cocos (Keeling) Islands",
    "iso": true
  },
  {
    "id": "co",
    "name": "Colombia",
    "iso": true
  },
  {
    "id": "km",
    "name": "Comoros",
    "iso": true
  },
  {
    "id": "ck",
    "name": "Cook Islands",
    "iso": true
  },
  {
    "id": "cr",
    "name": "Costa Rica",
    "iso": true
  },
  {
    "id": "hr",
    "name": "Croatia",
    "iso": true,
    "artist": "Nina Kraljić",
    "song": "Lighthouse",
    "runningOrder": 17,
    "finalPlace": 23,
    "total": 73,
    "jury": 40,
    "televote": 33,
    "televotePlace": 19,
    "juryPlace": 22
  },
  {
    "id": "cu",
    "name": "Cuba",
    "iso": true
  },
  {
    "id": "cw",
    "name": "Curaçao",
    "iso": true
  },
  {
    "id": "cy",
    "name": "Cyprus",
    "iso": true,
    "artist": "Minus One",
    "song": "Alter Ego",
    "runningOrder": 14,
    "finalPlace": 21,
    "total": 96,
    "jury": 43,
    "televote": 53,
    "televotePlace": 15,
    "juryPlace": 20
  },
  {
    "id": "cz",
    "name": "Czech Republic",
    "iso": true,
    "artist": "Gabriela Gunčíková",
    "song": "I Stand",
    "runningOrder": 2,
    "finalPlace": 25,
    "total": 41,
    "jury": 41,
    "televote": 0,
    "juryPlace": 21,
    "televotePlace": 26
  },
  {
    "id": "ci",
    "name": "Côte d'Ivoire",
    "iso": true
  },
  {
    "id": "cd",
    "name": "Democratic Republic of the Congo",
    "iso": true
  },
  {
    "id": "dk",
    "name": "Denmark",
    "iso": true
  },
  {
    "id": "dj",
    "name": "Djibouti",
    "iso": true
  },
  {
    "id": "dm",
    "name": "Dominica",
    "iso": true
  },
  {
    "id": "do",
    "name": "Dominican Republic",
    "iso": true
  },
  {
    "id": "ec",
    "name": "Ecuador",
    "iso": true
  },
  {
    "id": "eg",
    "name": "Egypt",
    "iso": true
  },
  {
    "id": "sv",
    "name": "El Salvador",
    "iso": true
  },
  {
    "id": "gq",
    "name": "Equatorial Guinea",
    "iso": true
  },
  {
    "id": "er",
    "name": "Eritrea",
    "iso": true
  },
  {
    "id": "ee",
    "name": "Estonia",
    "iso": true
  },
  {
    "id": "sz",
    "name": "Eswatini",
    "iso": true
  },
  {
    "id": "et",
    "name": "Ethiopia",
    "iso": true
  },
  {
    "id": "mk",
    "name": "F.Y.R. Macedonia",
    "iso": true
  },
  {
    "id": "fk",
    "name": "Falkland Islands",
    "iso": true
  },
  {
    "id": "fo",
    "name": "Faroe Islands",
    "iso": true
  },
  {
    "id": "fm",
    "name": "Federated States of Micronesia",
    "iso": true
  },
  {
    "id": "fj",
    "name": "Fiji",
    "iso": true
  },
  {
    "id": "fi",
    "name": "Finland",
    "iso": true
  },
  {
    "id": "fr",
    "name": "France",
    "iso": true,
    "artist": "Amir",
    "song": "J'ai cherché",
    "runningOrder": 11,
    "finalPlace": 6,
    "total": 257,
    "jury": 148,
    "televote": 109,
    "juryPlace": 3,
    "televotePlace": 9
  },
  {
    "id": "gf",
    "name": "French Guiana",
    "iso": true
  },
  {
    "id": "pf",
    "name": "French Polynesia",
    "iso": true
  },
  {
    "id": "tf",
    "name": "French Southern Territories",
    "iso": true
  },
  {
    "id": "ga",
    "name": "Gabon",
    "iso": true
  },
  {
    "id": "gm",
    "name": "Gambia",
    "iso": true
  },
  {
    "id": "ge",
    "name": "Georgia",
    "iso": true,
    "artist": "Nika Kocharov and Young Georgian Lolitaz",
    "song": "Midnight Gold",
    "runningOrder": 23,
    "finalPlace": 20,
    "total": 104,
    "jury": 80,
    "televote": 24,
    "juryPlace": 14,
    "televotePlace": 20
  },
  {
    "id": "de",
    "name": "Germany",
    "iso": true,
    "artist": "Jamie-Lee",
    "song": "Ghost",
    "runningOrder": 10,
    "finalPlace": 26,
    "total": 11,
    "jury": 1,
    "televote": 10,
    "televotePlace": 24,
    "juryPlace": 26
  },
  {
    "id": "gh",
    "name": "Ghana",
    "iso": true
  },
  {
    "id": "gi",
    "name": "Gibraltar",
    "iso": true
  },
  {
    "id": "gr",
    "name": "Greece",
    "iso": true
  },
  {
    "id": "gl",
    "name": "Greenland",
    "iso": true
  },
  {
    "id": "gd",
    "name": "Grenada",
    "iso": true
  },
  {
    "id": "gp",
    "name": "Guadeloupe",
    "iso": true
  },
  {
    "id": "gu",
    "name": "Guam",
    "iso": true
  },
  {
    "id": "gt",
    "name": "Guatemala",
    "iso": true
  },
  {
    "id": "gg",
    "name": "Guernsey",
    "iso": true
  },
  {
    "id": "gn",
    "name": "Guinea",
    "iso": true
  },
  {
    "id": "gw",
    "name": "Guinea-Bissau",
    "iso": true
  },
  {
    "id": "gy",
    "name": "Guyana",
    "iso": true
  },
  {
    "id": "ht",
    "name": "Haiti",
    "iso": true
  },
  {
    "id": "hm",
    "name": "Heard Island and McDonald Islands",
    "iso": true
  },
  {
    "id": "va",
    "name": "Holy See",
    "iso": true
  },
  {
    "id": "hn",
    "name": "Honduras",
    "iso": true
  },
  {
    "id": "hk",
    "name": "Hong Kong",
    "iso": true
  },
  {
    "id": "hu",
    "name": "Hungary",
    "iso": true,
    "artist": "Freddie",
    "song": "Pioneer",
    "runningOrder": 5,
    "finalPlace": 19,
    "total": 108,
    "jury": 52,
    "televote": 56,
    "televotePlace": 14,
    "juryPlace": 18
  },
  {
    "id": "is",
    "name": "Iceland",
    "iso": true
  },
  {
    "id": "in",
    "name": "India",
    "iso": true
  },
  {
    "id": "id",
    "name": "Indonesia",
    "iso": true
  },
  {
    "id": "ir",
    "name": "Iran",
    "iso": true
  },
  {
    "id": "iq",
    "name": "Iraq",
    "iso": true
  },
  {
    "id": "ie",
    "name": "Ireland",
    "iso": true
  },
  {
    "id": "im",
    "name": "Isle of Man",
    "iso": true
  },
  {
    "id": "il",
    "name": "Israel",
    "iso": true,
    "artist": "Hovi Star",
    "song": "Made of Stars",
    "runningOrder": 7,
    "finalPlace": 14,
    "total": 135,
    "jury": 124,
    "televote": 11,
    "juryPlace": 8,
    "televotePlace": 22
  },
  {
    "id": "it",
    "name": "Italy",
    "iso": true,
    "artist": "Francesca Michielin",
    "song": "No Degree of Separation",
    "runningOrder": 6,
    "finalPlace": 16,
    "total": 124,
    "jury": 90,
    "televote": 34,
    "juryPlace": 13,
    "televotePlace": 18
  },
  {
    "id": "jm",
    "name": "Jamaica",
    "iso": true
  },
  {
    "id": "jp",
    "name": "Japan",
    "iso": true
  },
  {
    "id": "je",
    "name": "Jersey",
    "iso": true
  },
  {
    "id": "jo",
    "name": "Jordan",
    "iso": true
  },
  {
    "id": "kz",
    "name": "Kazakhstan",
    "iso": true
  },
  {
    "id": "ke",
    "name": "Kenya",
    "iso": true
  },
  {
    "id": "ki",
    "name": "Kiribati",
    "iso": true
  },
  {
    "id": "xk",
    "name": "Kosovo",
    "iso": false
  },
  {
    "id": "kw",
    "name": "Kuwait",
    "iso": true
  },
  {
    "id": "kg",
    "name": "Kyrgyzstan",
    "iso": true
  },
  {
    "id": "la",
    "name": "Laos",
    "iso": true
  },
  {
    "id": "lv",
    "name": "Latvia",
    "iso": true,
    "artist": "Justs",
    "song": "Heartbeat",
    "runningOrder": 20,
    "finalPlace": 15,
    "total": 132,
    "jury": 69,
    "televote": 63,
    "televotePlace": 13,
    "juryPlace": 15
  },
  {
    "id": "lb",
    "name": "Lebanon",
    "iso": true
  },
  {
    "id": "ls",
    "name": "Lesotho",
    "iso": true
  },
  {
    "id": "lr",
    "name": "Liberia",
    "iso": true
  },
  {
    "id": "ly",
    "name": "Libya",
    "iso": true
  },
  {
    "id": "li",
    "name": "Liechtenstein",
    "iso": true
  },
  {
    "id": "lt",
    "name": "Lithuania",
    "iso": true,
    "artist": "Donny Montell",
    "song": "I've Been Waiting for This Night",
    "runningOrder": 16,
    "finalPlace": 9,
    "total": 200,
    "jury": 104,
    "televote": 96,
    "televotePlace": 10,
    "juryPlace": 12
  },
  {
    "id": "lu",
    "name": "Luxembourg",
    "iso": true
  },
  {
    "id": "mo",
    "name": "Macau",
    "iso": true
  },
  {
    "id": "mg",
    "name": "Madagascar",
    "iso": true
  },
  {
    "id": "mw",
    "name": "Malawi",
    "iso": true
  },
  {
    "id": "my",
    "name": "Malaysia",
    "iso": true
  },
  {
    "id": "mv",
    "name": "Maldives",
    "iso": true
  },
  {
    "id": "ml",
    "name": "Mali",
    "iso": true
  },
  {
    "id": "mt",
    "name": "Malta",
    "iso": true,
    "artist": "Ira Losco",
    "song": "Walk on Water",
    "runningOrder": 22,
    "finalPlace": 12,
    "total": 153,
    "jury": 137,
    "televote": 16,
    "juryPlace": 4,
    "televotePlace": 21
  },
  {
    "id": "mh",
    "name": "Marshall Islands",
    "iso": true
  },
  {
    "id": "mq",
    "name": "Martinique",
    "iso": true
  },
  {
    "id": "mr",
    "name": "Mauritania",
    "iso": true
  },
  {
    "id": "mu",
    "name": "Mauritius",
    "iso": true
  },
  {
    "id": "yt",
    "name": "Mayotte",
    "iso": true
  },
  {
    "id": "mx",
    "name": "Mexico",
    "iso": true
  },
  {
    "id": "md",
    "name": "Moldova",
    "iso": true
  },
  {
    "id": "mc",
    "name": "Monaco",
    "iso": true
  },
  {
    "id": "mn",
    "name": "Mongolia",
    "iso": true
  },
  {
    "id": "me",
    "name": "Montenegro",
    "iso": true
  },
  {
    "id": "ms",
    "name": "Montserrat",
    "iso": true
  },
  {
    "id": "ma",
    "name": "Morocco",
    "iso": true
  },
  {
    "id": "mz",
    "name": "Mozambique",
    "iso": true
  },
  {
    "id": "mm",
    "name": "Myanmar",
    "iso": true
  },
  {
    "id": "na",
    "name": "Namibia",
    "iso": true
  },
  {
    "id": "nr",
    "name": "Nauru",
    "iso": true
  },
  {
    "id": "np",
    "name": "Nepal",
    "iso": true
  },
  {
    "id": "nl",
    "name": "Netherlands",
    "iso": true,
    "artist": "Douwe Bob",
    "song": "Slow Down",
    "runningOrder": 3,
    "finalPlace": 11,
    "total": 153,
    "jury": 114,
    "televote": 39,
    "juryPlace": 11,
    "televotePlace": 17
  },
  {
    "id": "nc",
    "name": "New Caledonia",
    "iso": true
  },
  {
    "id": "nz",
    "name": "New Zealand",
    "iso": true
  },
  {
    "id": "ni",
    "name": "Nicaragua",
    "iso": true
  },
  {
    "id": "ne",
    "name": "Niger",
    "iso": true
  },
  {
    "id": "ng",
    "name": "Nigeria",
    "iso": true
  },
  {
    "id": "nu",
    "name": "Niue",
    "iso": true
  },
  {
    "id": "nf",
    "name": "Norfolk Island",
    "iso": true
  },
  {
    "id": "kp",
    "name": "North Korea",
    "iso": true
  },
  {
    "id": "mp",
    "name": "Northern Mariana Islands",
    "iso": true
  },
  {
    "id": "no",
    "name": "Norway",
    "iso": true
  },
  {
    "id": "om",
    "name": "Oman",
    "iso": true
  },
  {
    "id": "pk",
    "name": "Pakistan",
    "iso": true
  },
  {
    "id": "pw",
    "name": "Palau",
    "iso": true
  },
  {
    "id": "pa",
    "name": "Panama",
    "iso": true
  },
  {
    "id": "pg",
    "name": "Papua New Guinea",
    "iso": true
  },
  {
    "id": "py",
    "name": "Paraguay",
    "iso": true
  },
  {
    "id": "pe",
    "name": "Peru",
    "iso": true
  },
  {
    "id": "ph",
    "name": "Philippines",
    "iso": true
  },
  {
    "id": "pn",
    "name": "Pitcairn",
    "iso": true
  },
  {
    "id": "pl",
    "name": "Poland",
    "iso": true,
    "artist": "Michał Szpak",
    "song": "Color of Your Life",
    "runningOrder": 12,
    "finalPlace": 8,
    "total": 229,
    "jury": 7,
    "televote": 222,
    "televotePlace": 3,
    "juryPlace": 25
  },
  {
    "id": "pt",
    "name": "Portugal",
    "iso": true
  },
  {
    "id": "pr",
    "name": "Puerto Rico",
    "iso": true
  },
  {
    "id": "qa",
    "name": "Qatar",
    "iso": true
  },
  {
    "id": "cg",
    "name": "Republic of the Congo",
    "iso": true
  },
  {
    "id": "ro",
    "name": "Romania",
    "iso": true
  },
  {
    "id": "ru",
    "name": "Russia",
    "iso": true,
    "artist": "Sergey Lazarev",
    "song": "You Are the Only One",
    "runningOrder": 18,
    "finalPlace": 3,
    "total": 491,
    "jury": 130,
    "televote": 361,
    "televotePlace": 1,
    "juryPlace": 5
  },
  {
    "id": "rw",
    "name": "Rwanda",
    "iso": true
  },
  {
    "id": "re",
    "name": "Réunion",
    "iso": true
  },
  {
    "id": "bl",
    "name": "Saint Barthélemy",
    "iso": true
  },
  {
    "id": "sh",
    "name": "Saint Helena, Ascension and Tristan da Cunha",
    "iso": true
  },
  {
    "id": "kn",
    "name": "Saint Kitts and Nevis",
    "iso": true
  },
  {
    "id": "lc",
    "name": "Saint Lucia",
    "iso": true
  },
  {
    "id": "mf",
    "name": "Saint Martin",
    "iso": true
  },
  {
    "id": "pm",
    "name": "Saint Pierre and Miquelon",
    "iso": true
  },
  {
    "id": "vc",
    "name": "Saint Vincent and the Grenadines",
    "iso": true
  },
  {
    "id": "ws",
    "name": "Samoa",
    "iso": true
  },
  {
    "id": "sm",
    "name": "San Marino",
    "iso": true
  },
  {
    "id": "st",
    "name": "Sao Tome and Principe",
    "iso": true
  },
  {
    "id": "sa",
    "name": "Saudi Arabia",
    "iso": true
  },
  {
    "id": "sn",
    "name": "Senegal",
    "iso": true
  },
  {
    "id": "rs",
    "name": "Serbia",
    "iso": true,
    "artist": "Sanja Vučić Zaa",
    "song": "Goodbye (Shelter)",
    "runningOrder": 15,
    "finalPlace": 18,
    "total": 115,
    "jury": 35,
    "televote": 80,
    "televotePlace": 11,
    "juryPlace": 23
  },
  {
    "id": "sc",
    "name": "Seychelles",
    "iso": true
  },
  {
    "id": "sl",
    "name": "Sierra Leone",
    "iso": true
  },
  {
    "id": "sg",
    "name": "Singapore",
    "iso": true
  },
  {
    "id": "sx",
    "name": "Sint Maarten",
    "iso": true
  },
  {
    "id": "sk",
    "name": "Slovakia",
    "iso": true
  },
  {
    "id": "si",
    "name": "Slovenia",
    "iso": true
  },
  {
    "id": "sb",
    "name": "Solomon Islands",
    "iso": true
  },
  {
    "id": "so",
    "name": "Somalia",
    "iso": true
  },
  {
    "id": "za",
    "name": "South Africa",
    "iso": true
  },
  {
    "id": "gs",
    "name": "South Georgia and the South Sandwich Islands",
    "iso": true
  },
  {
    "id": "kr",
    "name": "South Korea",
    "iso": true
  },
  {
    "id": "ss",
    "name": "South Sudan",
    "iso": true
  },
  {
    "id": "es",
    "name": "Spain",
    "iso": true,
    "artist": "Barei",
    "song": "Say Yay!",
    "runningOrder": 19,
    "finalPlace": 22,
    "total": 77,
    "jury": 67,
    "televote": 10,
    "juryPlace": 16,
    "televotePlace": 23
  },
  {
    "id": "lk",
    "name": "Sri Lanka",
    "iso": true
  },
  {
    "id": "ps",
    "name": "State of Palestine",
    "iso": true
  },
  {
    "id": "sd",
    "name": "Sudan",
    "iso": true
  },
  {
    "id": "sr",
    "name": "Suriname",
    "iso": true
  },
  {
    "id": "sj",
    "name": "Svalbard and Jan Mayen",
    "iso": true
  },
  {
    "id": "se",
    "name": "Sweden",
    "iso": true,
    "artist": "Frans",
    "song": "If I Were Sorry",
    "runningOrder": 9,
    "finalPlace": 5,
    "total": 261,
    "jury": 122,
    "televote": 139,
    "televotePlace": 6,
    "juryPlace": 9
  },
  {
    "id": "ch",
    "name": "Switzerland",
    "iso": true
  },
  {
    "id": "sy",
    "name": "Syria",
    "iso": true
  },
  {
    "id": "tw",
    "name": "Taiwan",
    "iso": true
  },
  {
    "id": "tj",
    "name": "Tajikistan",
    "iso": true
  },
  {
    "id": "tz",
    "name": "Tanzania",
    "iso": true
  },
  {
    "id": "th",
    "name": "Thailand",
    "iso": true
  },
  {
    "id": "tl",
    "name": "Timor-Leste",
    "iso": true
  },
  {
    "id": "tg",
    "name": "Togo",
    "iso": true
  },
  {
    "id": "tk",
    "name": "Tokelau",
    "iso": true
  },
  {
    "id": "to",
    "name": "Tonga",
    "iso": true
  },
  {
    "id": "tt",
    "name": "Trinidad and Tobago",
    "iso": true
  },
  {
    "id": "tn",
    "name": "Tunisia",
    "iso": true
  },
  {
    "id": "tm",
    "name": "Turkmenistan",
    "iso": true
  },
  {
    "id": "tc",
    "name": "Turks and Caicos Islands",
    "iso": true
  },
  {
    "id": "tv",
    "name": "Tuvalu",
    "iso": true
  },
  {
    "id": "tr",
    "name": "Türkiye",
    "iso": true
  },
  {
    "id": "ug",
    "name": "Uganda",
    "iso": true
  },
  {
    "id": "ua",
    "name": "Ukraine",
    "iso": true,
    "artist": "Jamala",
    "song": "1944",
    "runningOrder": 21,
    "finalPlace": 1,
    "total": 534,
    "jury": 211,
    "televote": 323,
    "juryPlace": 2,
    "televotePlace": 2
  },
  {
    "id": "ae",
    "name": "United Arab Emirates",
    "iso": true
  },
  {
    "id": "gb",
    "name": "United Kingdom",
    "iso": true,
    "artist": "Joe and Jake",
    "song": "You're Not Alone",
    "runningOrder": 25,
    "finalPlace": 24,
    "total": 62,
    "jury": 54,
    "televote": 8,
    "juryPlace": 17,
    "televotePlace": 25
  },
  {
    "id": "um",
    "name": "United States Minor Outlying Islands",
    "iso": true
  },
  {
    "id": "us",
    "name": "United States",
    "iso": true
  },
  {
    "id": "uy",
    "name": "Uruguay",
    "iso": true
  },
  {
    "id": "uz",
    "name": "Uzbekistan",
    "iso": true
  },
  {
    "id": "vu",
    "name": "Vanuatu",
    "iso": true
  },
  {
    "id": "ve",
    "name": "Venezuela",
    "iso": true
  },
  {
    "id": "vn",
    "name": "Vietnam",
    "iso": true
  },
  {
    "id": "vg",
    "name": "Virgin Islands (British)",
    "iso": true
  },
  {
    "id": "vi",
    "name": "Virgin Islands (U.S.)",
    "iso": true
  },
  {
    "id": "wf",
    "name": "Wallis and Futuna",
    "iso": true
  },
  {
    "id": "eh",
    "name": "Western Sahara",
    "iso": true
  },
  {
    "id": "ye",
    "name": "Yemen",
    "iso": true
  },
  {
    "id": "zm",
    "name": "Zambia",
    "iso": true
  },
  {
    "id": "zw",
    "name": "Zimbabwe",
    "iso": true
  }
];
  return Object.freeze(countries.map(country=>Object.freeze(country)));
});
