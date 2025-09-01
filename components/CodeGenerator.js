import { useState } from 'react';
import { Play, Code, CheckCircle, AlertCircle, Loader, Eye, Copy } from 'lucide-react';

export default function CodeGenerator() {
  const [userPrompt, setUserPrompt] = useState('');
  const [generatedCode, setGeneratedCode] = useState('');
  const [validationResults, setValidationResults] = useState([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [currentStep, setCurrentStep] = useState('');
  const [iterationCount, setIterationCount] = useState(0);

  const generateCode = async () => {
    if (!userPrompt.trim()) return;
    
    setIsGenerating(true);
    setIterationCount(0);
    setValidationResults([]);
    setCurrentStep('Génération du code initial...');
    
    try {
      // Étape 1: Génération
      const generateRes = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: userPrompt })
      });
      
      const generateData = await generateRes.json();
      if (!generateData.success) throw new Error(generateData.error);
      
      let code = generateData.code;
      setGeneratedCode(code);
      
      // Boucle de correction (max 3 itérations)
      for (let i = 0; i < 3; i++) {
        setIterationCount(i + 1);
        setCurrentStep(`Validation (${i + 1}/3)...`);
        
        // Étape 2: Validation
        const validateRes = await fetch('/api/validate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code })
        });
        
        const validateData = await validateRes.json();
        if (!validateData.success) throw new Error(validateData.error);
        
        setValidationResults(validateData.issues);
        
        if (validateData.errorCount === 0) {
          setCurrentStep('✅ Code validé avec succès !');
          break;
        }
        
        if (i < 2) {
          setCurrentStep(`Correction (${i + 1}/3)...`);
          
          // Étape 3: Correction
          const correctRes = await fetch('/api/correct', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ code, issues: validateData.issues })
          });
          
          const correctData = await correctRes.json();
          if (!correctData.success) throw new Error(correctData.error);
          
          code = correctData.code;
          setGeneratedCode(code);
        }
      }
      
    } catch (error) {
      setCurrentStep(`❌ Erreur: ${error.message}`);
      setValidationResults([{
        type: 'error',
        message: error.message
      }]);
    } finally {
      setIsGenerating(false);
    }
  };

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(generatedCode);
    } catch (error) {
      console.error('Erreur copie:', error);
    }
  };

  const suggestions = [
    "un formulaire de contact moderne avec validation",
    "une carte de profil utilisateur avec statistiques", 
    "un tableau de bord avec métriques interactives",
    "une galerie d'images avec filtres"
  ];

  const errorCount = validationResults.filter(r => r.type === 'error').length;
  const warningCount = validationResults.filter(r => r.type === 'warning').length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">Agent Autocorrecteur</h1>
          <p className="text-purple-200">Générateur de code IA avec validation automatique</p>
        </div>

        {/* Input */}
        <div className="bg-white/10 backdrop-blur-md rounded-xl p-6 mb-6 border border-white/20">
          <div className="flex flex-col gap-4">
            <div className="flex gap-4">
              <input
                type="text"
                value={userPrompt}
                onChange={(e) => setUserPrompt(e.target.value)}
                placeholder="Décrivez le composant à créer..."
                className="flex-1 px-4 py-3 bg-white/20 border border-white/30 rounded-lg text-white placeholder-white/60 focus:outline-none focus:ring-2 focus:ring-purple-400"
                disabled={isGenerating}
              />
              <button
                onClick={generateCode}
                disabled={isGenerating || !userPrompt.trim()}
                className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg font-medium hover:from-purple-700 hover:to-pink-700 disabled:opacity-50 transition-all flex items-center gap-2"
              >
                {isGenerating ? <Loader className="animate-spin" size={20} /> : <Play size={20} />}
                {isGenerating ? 'Génération...' : 'Générer'}
              </button>
            </div>
            
            {/* Suggestions */}
            <div className="flex flex-wrap gap-2">
              <span className="text-white/70 text-sm">Suggestions:</span>
              {suggestions.map((suggestion, index) => (
                <button
                  key={index}
                  onClick={() => setUserPrompt(suggestion)}
                  disabled={isGenerating}
                  className="px-3 py-1 bg-white/20 hover:bg-white/30 text-white/80 text-xs rounded-full transition-all disabled:opacity-50"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Status */}
        {isGenerating && (
          <div className="bg-blue-500/20 border border-blue-500/30 rounded-lg p-4 mb-6">
            <div className="flex items-center gap-3">
              <Loader className="animate-spin text-blue-400" size={20} />
              <span className="text-blue-100">{currentStep}</span>
              {iterationCount > 0 && (
                <span className="text-blue-300 text-sm">Itération {iterationCount}/3</span>
              )}
            </div>
          </div>
        )}

        {/* Validation Results */}
        {validationResults.length > 0 && (
          <div className="bg-white/10 backdrop-blur-md rounded-xl p-6 mb-6 border border-white/20">
            <h3 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
              <CheckCircle className="text-green-400" size={24} />
              Résultats de validation
            </h3>
            <div className="flex gap-4 mb-4">
              <span className="text-white">{errorCount} erreurs</span>
              <span className="text-white">{warningCount} avertissements</span>
            </div>
            <div className="space-y-2">
              {validationResults.map((result, index) => (
                <div
                  key={index}
                  className={`p-3 rounded-lg border ${
                    result.type === 'error'
                      ? 'bg-red-500/20 border-red-500/30 text-red-100'
                      : 'bg-yellow-500/20 border-yellow-500/30 text-yellow-100'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <AlertCircle size={16} />
                    <span className="font-medium">{result.type.toUpperCase()}</span>
                  </div>
                  <p className="mt-1">{result.message}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Results */}
        {generatedCode && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Code Panel */}
            <div className="bg-white/10 backdrop-blur-md rounded-xl p-6 border border-white/20">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-semibold text-white flex items-center gap-2">
                  <Code className="text-blue-400" size={24} />
                  Code généré
                </h3>
                <div className="flex items-center gap-3">
                  <button
                    onClick={copyCode}
                    className="flex items-center gap-1 px-3 py-1 bg-white/20 hover:bg-white/30 text-white text-sm rounded-lg transition-colors"
                  >
                    <Copy size={14} />
                    Copier
                  </button>
                  {errorCount === 0 && (
                    <span className="text-green-400 text-sm flex items-center gap-1">
                      <CheckCircle size={14} />
                      Validé
                    </span>
                  )}
                </div>
              </div>
              <pre className="bg-slate-900/50 p-4 rounded-lg text-sm text-green-300 overflow-auto max-h-96 border border-slate-700">
                <code>{generatedCode}</code>
              </pre>
            </div>

            {/* Preview Panel */}
            <div className="bg-white/10 backdrop-blur-md rounded-xl p-6 border border-white/20">
              <h3 className="text-xl font-semibold text-white flex items-center gap-2 mb-4">
                <Eye className="text-green-400" size={24} />
                Aperçu
              </h3>
              <div className="bg-white rounded-lg p-4 min-h-64">
                <p className="text-gray-600">L'aperçu en temps réel sera disponible dans une future version.</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}