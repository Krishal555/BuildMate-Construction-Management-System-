import dotenv from 'dotenv';
dotenv.config();

export const chatWithAI = async (req, res) => {
  try {
    const { message } = req.body;
    
    // In production, integrate actual LLM:
    // const response = await openai.chat.completions.create({...})
    
    // For now, fallback mock response for demo
    const msg = message.toLowerCase();
    let reply = `## AI Construction Assistant\nI received your query: "${message}".\n\nTo provide real live estimates or code references, please configure the \`AI_API_KEY\` in your environment variables. I am currently running in offline mock mode.`;
    
    if ((msg.includes('cost') || msg.includes('price')) && msg.includes('house')) {
        reply = `## Construction Cost Estimate\n\n**Rough Estimate:**\n- Base Rate: NPR 2,800–3,400/sqft\n- Expected Total: Depends on area.\n\n> 💡 Use the **Smart Cost Estimator** for exact figures.`;
    }

    res.status(200).json({ reply });
  } catch (error) {
    res.status(500).json({ message: 'AI failed', error: error.message });
  }
};
