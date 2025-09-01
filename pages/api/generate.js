export default async function handler(req, res) {
    if (req.method !== 'POST') {
      return res.status(405).json({ error: 'Method not allowed' });
    }
  
    const { prompt } = req.body;
  
    try {
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": process.env.CLAUDE_API_KEY,
          "anthropic-version": "2023-06-01"
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 2000,
          messages: [{
            role: "user",
            content: `Génère un composant React fonctionnel moderne pour: "${prompt}"
  
  INSTRUCTIONS STRICTES:
  - Utilise uniquement React avec hooks
  - Utilise Tailwind CSS pour le styling
  - Crée une interface moderne et responsive
  - Le composant doit être exporté par défaut
  - Code complet et fonctionnel uniquement
  
  Réponds UNIQUEMENT avec le code JavaScript/React, sans backticks.`
          }]
        })
      });
  
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(`API Error: ${data.error?.message || 'Unknown error'}`);
      }
  
      res.status(200).json({ 
        code: data.content[0].text.trim(),
        success: true 
      });
    } catch (error) {
      console.error('Generate API Error:', error);
      res.status(500).json({ 
        error: 'Erreur de génération', 
        details: error.message 
      });
    }
  }