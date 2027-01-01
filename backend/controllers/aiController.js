const { GoogleGenAI } = require('@google/genai');
const Expense = require('../models/expense');

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const ALLOWED_CATEGORIES = ['Food', 'Petrol', 'Salary', 'Shopping', 'Bills', 'Other'];

exports.suggestCategory = async (req, res) => {
  try {
    const { description } = req.body;
    if (!description || !description.trim()) {
      return res.status(400).json({ message: 'Description is required' });
    }

    const prompt = `Categorize this expense description into EXACTLY ONE of the following categories: ${ALLOWED_CATEGORIES.join(', ')}.
Expense description: "${description.trim()}"
Reply with only the single category name and nothing else.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
    });

    const rawCategory = (response.text || '').trim();
    const matched =
      ALLOWED_CATEGORIES.find(
        (cat) => cat.toLowerCase() === rawCategory.toLowerCase()
      ) || 'Other';

    return res.status(200).json({ category: matched });
  } catch (error) {
    console.error('AI Category Error:', error);
    return res.status(500).json({ message: 'Failed to suggest category' });
  }
};

exports.getSpendingInsights = async (req, res) => {
  try {
    const expenses = await Expense.findAll({
      where: { UserId: req.user.id },
      attributes: ['amount', 'description', 'category'],
      raw: true,
    });

    if (!expenses.length) {
      return res.status(200).json({
        insight: 'Add a few expenses first so AI can analyze your spending habits!',
      });
    }

    const summary = expenses
      .map((e) => `₹${e.amount} on ${e.category} (${e.description})`)
      .join('; ');

    const prompt = `You are a concise personal finance assistant. Analyze these user expenses and give 2-3 short, practical bullet points (total under 60 words) highlighting their top spending category and one saving tip:\n${summary}`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
    });

    return res.status(200).json({ insight: response.text });
  } catch (error) {
    console.error('AI Insight Error:', error);
    return res.status(500).json({ message: 'Failed to generate insights' });
  }
};

// async function generateWithRetry(prompt, retries = 2, delayMs = 1500) {
//   for (let i = 0; i <= retries; i++) {
//     try {
//       return await ai.models.generateContent({
//         model: 'gemini-3.5-flash-lite',
//         contents: prompt,
//       });
//     } catch (err) {
//       const isTemporary = err.status === 503 || err.status === 429;
//       if (isTemporary && i < retries) {
//         await new Promise((resolve) => setTimeout(resolve, delayMs));
//         continue;
//       }
//       throw err;
//     }
//   }
// }