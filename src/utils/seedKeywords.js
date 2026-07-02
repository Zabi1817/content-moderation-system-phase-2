const KeywordList = require('../models/KeywordList');

/**
 * Starter set of keywords for scoring.
 * NOTE: These are placeholder examples for testing/development.
 */
const starterKeywords = [
  {
    category: 'hate',
    keywords: ['hateword1', 'hateword2', 'hateword3', 'hateword4', 'hateword5'],
    severityWeight: 15,
    isActive: true,
  },
  {
    category: 'spam',
    keywords: ['buyonline', 'freegift', 'clickhere', 'cheapdeals', 'winmoney'],
    severityWeight: 5,
    isActive: true,
  },
  {
    category: 'abuse',
    keywords: ['abuseword1', 'abuseword2', 'abuseword3', 'abuseword4', 'abuseword5'],
    severityWeight: 10,
    isActive: true,
  },
  {
    category: 'offensive',
    keywords: ['offense1', 'offense2', 'offense3', 'offense4', 'offense5'],
    severityWeight: 8,
    isActive: true,
  }
];

/**
 * Seeds default KeywordList configurations if the collection is empty.
 */
async function seedKeywordLists() {
  const count = await KeywordList.countDocuments();
  if (count === 0) {
    console.log('KeywordList collection is empty. Seeding starter keywords...');
    for (const list of starterKeywords) {
      await KeywordList.create(list);
    }
    console.log('Seeded starter keywords successfully.');
  } else {
    console.log('KeywordList collection already has items. Skipping seed.');
  }
}

module.exports = { seedKeywordLists };
