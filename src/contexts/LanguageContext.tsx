import React, { createContext, useContext, useEffect, useState } from 'react';
import { settingsService } from '../services/settingsService';

interface Translations {
  [key: string]: {
    [key: string]: string;
  };
}

const translations: Translations = {
  en: {
    // Navigation
    'nav.dashboard': 'Dashboard',
    'nav.imageGenerator': 'Image Generator',
    'nav.videoGenerator': 'Video Generator',
    'nav.modelBrowser': 'Model Browser',
    'nav.modelManager': 'Model Manager',
    'nav.settings': 'Settings',
    
    // Dashboard
    'dashboard.welcome': 'Welcome to AI Studio',
    'dashboard.subtitle': 'Create stunning images and videos with AI-powered models from CivitAI',
    'dashboard.generateImage': 'Generate Image',
    'dashboard.generateVideo': 'Generate Video',
    'dashboard.imagesGenerated': 'Images Generated',
    'dashboard.videosCreated': 'Videos Created',
    'dashboard.modelsInstalled': 'Models Installed',
    'dashboard.queueItems': 'Queue Items',
    'dashboard.recentGenerations': 'Recent Generations',
    'dashboard.quickGenerate': 'Quick Generate',
    'dashboard.modelStatus': 'Model Status',
    'dashboard.manageModels': 'Manage Models',
    
    // Image Generator
    'imageGen.title': 'Image Generator',
    'imageGen.prompt': 'Prompt',
    'imageGen.promptPlaceholder': 'Describe what you want to generate...',
    'imageGen.negativePrompt': 'Negative Prompt',
    'imageGen.negativePromptPlaceholder': 'What to avoid in the image...',
    'imageGen.model': 'Model',
    'imageGen.aspectRatio': 'Aspect Ratio',
    'imageGen.width': 'Width',
    'imageGen.height': 'Height',
    'imageGen.steps': 'Steps',
    'imageGen.cfgScale': 'CFG Scale',
    'imageGen.sampler': 'Sampler',
    'imageGen.seed': 'Seed',
    'imageGen.generate': 'Generate',
    'imageGen.generating': 'Generating...',
    'imageGen.generatedImages': 'Generated Images',
    'imageGen.noImages': 'No images generated yet',
    'imageGen.noImagesSubtext': 'Enter a prompt and click generate to create your first image',
    
    // Settings
    'settings.title': 'Settings',
    'settings.general': 'General',
    'settings.theme': 'Theme',
    'settings.language': 'Language',
    'settings.autoSave': 'Auto-save generated images',
    'settings.notifications': 'Enable notifications',
    'settings.aiService': 'AI Service Configuration',
    'settings.primaryService': 'Primary AI Service',
    'settings.generationDefaults': 'Generation Defaults',
    'settings.defaultSampler': 'Default Sampler',
    'settings.defaultSteps': 'Default Steps',
    'settings.defaultCfgScale': 'Default CFG Scale',
    'settings.maxBatchSize': 'Max Batch Size',
    'settings.storage': 'Storage',
    'settings.modelsDirectory': 'Models Directory',
    'settings.outputDirectory': 'Output Directory',
    'settings.maxStorage': 'Max Storage (GB)',
    'settings.autoCleanup': 'Auto-cleanup temporary files',
    'settings.save': 'Save Settings',
    'settings.reset': 'Reset to Defaults',
    
    // Common
    'common.loading': 'Loading...',
    'common.error': 'Error',
    'common.success': 'Success',
    'common.cancel': 'Cancel',
    'common.confirm': 'Confirm',
    'common.download': 'Download',
    'common.copy': 'Copy',
    'common.delete': 'Delete',
    'common.edit': 'Edit',
    'common.save': 'Save',
    'common.browse': 'Browse',
    'common.test': 'Test',
    'common.active': 'Active',
    'common.inactive': 'Inactive',
    'common.installed': 'Installed',
    'common.completed': 'Completed',
    'common.pending': 'Pending',
    'common.failed': 'Failed',
  },
  es: {
    // Navigation
    'nav.dashboard': 'Panel de Control',
    'nav.imageGenerator': 'Generador de Imágenes',
    'nav.videoGenerator': 'Generador de Videos',
    'nav.modelBrowser': 'Explorador de Modelos',
    'nav.modelManager': 'Gestor de Modelos',
    'nav.settings': 'Configuración',
    
    // Dashboard
    'dashboard.welcome': 'Bienvenido a AI Studio',
    'dashboard.subtitle': 'Crea imágenes y videos impresionantes con modelos de IA de CivitAI',
    'dashboard.generateImage': 'Generar Imagen',
    'dashboard.generateVideo': 'Generar Video',
    'dashboard.imagesGenerated': 'Imágenes Generadas',
    'dashboard.videosCreated': 'Videos Creados',
    'dashboard.modelsInstalled': 'Modelos Instalados',
    'dashboard.queueItems': 'Elementos en Cola',
    'dashboard.recentGenerations': 'Generaciones Recientes',
    'dashboard.quickGenerate': 'Generación Rápida',
    'dashboard.modelStatus': 'Estado del Modelo',
    'dashboard.manageModels': 'Gestionar Modelos',
    
    // Image Generator
    'imageGen.title': 'Generador de Imágenes',
    'imageGen.prompt': 'Prompt',
    'imageGen.promptPlaceholder': 'Describe lo que quieres generar...',
    'imageGen.negativePrompt': 'Prompt Negativo',
    'imageGen.negativePromptPlaceholder': 'Qué evitar en la imagen...',
    'imageGen.model': 'Modelo',
    'imageGen.aspectRatio': 'Relación de Aspecto',
    'imageGen.width': 'Ancho',
    'imageGen.height': 'Alto',
    'imageGen.steps': 'Pasos',
    'imageGen.cfgScale': 'Escala CFG',
    'imageGen.sampler': 'Muestreador',
    'imageGen.seed': 'Semilla',
    'imageGen.generate': 'Generar',
    'imageGen.generating': 'Generando...',
    'imageGen.generatedImages': 'Imágenes Generadas',
    'imageGen.noImages': 'No hay imágenes generadas aún',
    'imageGen.noImagesSubtext': 'Ingresa un prompt y haz clic en generar para crear tu primera imagen',
    
    // Settings
    'settings.title': 'Configuración',
    'settings.general': 'General',
    'settings.theme': 'Tema',
    'settings.language': 'Idioma',
    'settings.autoSave': 'Guardar automáticamente las imágenes generadas',
    'settings.notifications': 'Habilitar notificaciones',
    'settings.aiService': 'Configuración del Servicio de IA',
    'settings.primaryService': 'Servicio Principal de IA',
    'settings.generationDefaults': 'Valores por Defecto de Generación',
    'settings.defaultSampler': 'Muestreador por Defecto',
    'settings.defaultSteps': 'Pasos por Defecto',
    'settings.defaultCfgScale': 'Escala CFG por Defecto',
    'settings.maxBatchSize': 'Tamaño Máximo de Lote',
    'settings.storage': 'Almacenamiento',
    'settings.modelsDirectory': 'Directorio de Modelos',
    'settings.outputDirectory': 'Directorio de Salida',
    'settings.maxStorage': 'Almacenamiento Máximo (GB)',
    'settings.autoCleanup': 'Limpieza automática de archivos temporales',
    'settings.save': 'Guardar Configuración',
    'settings.reset': 'Restablecer a Valores por Defecto',
    
    // Common
    'common.loading': 'Cargando...',
    'common.error': 'Error',
    'common.success': 'Éxito',
    'common.cancel': 'Cancelar',
    'common.confirm': 'Confirmar',
    'common.download': 'Descargar',
    'common.copy': 'Copiar',
    'common.delete': 'Eliminar',
    'common.edit': 'Editar',
    'common.save': 'Guardar',
    'common.browse': 'Explorar',
    'common.test': 'Probar',
    'common.active': 'Activo',
    'common.inactive': 'Inactivo',
    'common.installed': 'Instalado',
    'common.completed': 'Completado',
    'common.pending': 'Pendiente',
    'common.failed': 'Fallido',
  },
  fr: {
    // Navigation
    'nav.dashboard': 'Tableau de Bord',
    'nav.imageGenerator': 'Générateur d\'Images',
    'nav.videoGenerator': 'Générateur de Vidéos',
    'nav.modelBrowser': 'Explorateur de Modèles',
    'nav.modelManager': 'Gestionnaire de Modèles',
    'nav.settings': 'Paramètres',
    
    // Dashboard
    'dashboard.welcome': 'Bienvenue dans AI Studio',
    'dashboard.subtitle': 'Créez des images et vidéos époustouflantes avec des modèles IA de CivitAI',
    'dashboard.generateImage': 'Générer une Image',
    'dashboard.generateVideo': 'Générer une Vidéo',
    'dashboard.imagesGenerated': 'Images Générées',
    'dashboard.videosCreated': 'Vidéos Créées',
    'dashboard.modelsInstalled': 'Modèles Installés',
    'dashboard.queueItems': 'Éléments en File',
    'dashboard.recentGenerations': 'Générations Récentes',
    'dashboard.quickGenerate': 'Génération Rapide',
    'dashboard.modelStatus': 'Statut du Modèle',
    'dashboard.manageModels': 'Gérer les Modèles',
    
    // Image Generator
    'imageGen.title': 'Générateur d\'Images',
    'imageGen.prompt': 'Prompt',
    'imageGen.promptPlaceholder': 'Décrivez ce que vous voulez générer...',
    'imageGen.negativePrompt': 'Prompt Négatif',
    'imageGen.negativePromptPlaceholder': 'Ce qu\'il faut éviter dans l\'image...',
    'imageGen.model': 'Modèle',
    'imageGen.aspectRatio': 'Ratio d\'Aspect',
    'imageGen.width': 'Largeur',
    'imageGen.height': 'Hauteur',
    'imageGen.steps': 'Étapes',
    'imageGen.cfgScale': 'Échelle CFG',
    'imageGen.sampler': 'Échantillonneur',
    'imageGen.seed': 'Graine',
    'imageGen.generate': 'Générer',
    'imageGen.generating': 'Génération...',
    'imageGen.generatedImages': 'Images Générées',
    'imageGen.noImages': 'Aucune image générée pour le moment',
    'imageGen.noImagesSubtext': 'Entrez un prompt et cliquez sur générer pour créer votre première image',
    
    // Settings
    'settings.title': 'Paramètres',
    'settings.general': 'Général',
    'settings.theme': 'Thème',
    'settings.language': 'Langue',
    'settings.autoSave': 'Sauvegarde automatique des images générées',
    'settings.notifications': 'Activer les notifications',
    'settings.aiService': 'Configuration du Service IA',
    'settings.primaryService': 'Service IA Principal',
    'settings.generationDefaults': 'Paramètres par Défaut de Génération',
    'settings.defaultSampler': 'Échantillonneur par Défaut',
    'settings.defaultSteps': 'Étapes par Défaut',
    'settings.defaultCfgScale': 'Échelle CFG par Défaut',
    'settings.maxBatchSize': 'Taille de Lot Maximale',
    'settings.storage': 'Stockage',
    'settings.modelsDirectory': 'Répertoire des Modèles',
    'settings.outputDirectory': 'Répertoire de Sortie',
    'settings.maxStorage': 'Stockage Maximum (GB)',
    'settings.autoCleanup': 'Nettoyage automatique des fichiers temporaires',
    'settings.save': 'Sauvegarder les Paramètres',
    'settings.reset': 'Rétablir les Valeurs par Défaut',
    
    // Common
    'common.loading': 'Chargement...',
    'common.error': 'Erreur',
    'common.success': 'Succès',
    'common.cancel': 'Annuler',
    'common.confirm': 'Confirmer',
    'common.download': 'Télécharger',
    'common.copy': 'Copier',
    'common.delete': 'Supprimer',
    'common.edit': 'Modifier',
    'common.save': 'Sauvegarder',
    'common.browse': 'Parcourir',
    'common.test': 'Tester',
    'common.active': 'Actif',
    'common.inactive': 'Inactif',
    'common.installed': 'Installé',
    'common.completed': 'Terminé',
    'common.pending': 'En Attente',
    'common.failed': 'Échoué',
  },
  de: {
    // Navigation
    'nav.dashboard': 'Dashboard',
    'nav.imageGenerator': 'Bildgenerator',
    'nav.videoGenerator': 'Videogenerator',
    'nav.modelBrowser': 'Modell-Browser',
    'nav.modelManager': 'Modell-Manager',
    'nav.settings': 'Einstellungen',
    
    // Dashboard
    'dashboard.welcome': 'Willkommen bei AI Studio',
    'dashboard.subtitle': 'Erstellen Sie beeindruckende Bilder und Videos mit KI-Modellen von CivitAI',
    'dashboard.generateImage': 'Bild Generieren',
    'dashboard.generateVideo': 'Video Generieren',
    'dashboard.imagesGenerated': 'Bilder Generiert',
    'dashboard.videosCreated': 'Videos Erstellt',
    'dashboard.modelsInstalled': 'Modelle Installiert',
    'dashboard.queueItems': 'Warteschlange',
    'dashboard.recentGenerations': 'Letzte Generierungen',
    'dashboard.quickGenerate': 'Schnell Generieren',
    'dashboard.modelStatus': 'Modell-Status',
    'dashboard.manageModels': 'Modelle Verwalten',
    
    // Image Generator
    'imageGen.title': 'Bildgenerator',
    'imageGen.prompt': 'Prompt',
    'imageGen.promptPlaceholder': 'Beschreiben Sie, was Sie generieren möchten...',
    'imageGen.negativePrompt': 'Negativer Prompt',
    'imageGen.negativePromptPlaceholder': 'Was im Bild vermieden werden soll...',
    'imageGen.model': 'Modell',
    'imageGen.aspectRatio': 'Seitenverhältnis',
    'imageGen.width': 'Breite',
    'imageGen.height': 'Höhe',
    'imageGen.steps': 'Schritte',
    'imageGen.cfgScale': 'CFG-Skala',
    'imageGen.sampler': 'Sampler',
    'imageGen.seed': 'Seed',
    'imageGen.generate': 'Generieren',
    'imageGen.generating': 'Generiere...',
    'imageGen.generatedImages': 'Generierte Bilder',
    'imageGen.noImages': 'Noch keine Bilder generiert',
    'imageGen.noImagesSubtext': 'Geben Sie einen Prompt ein und klicken Sie auf Generieren, um Ihr erstes Bild zu erstellen',
    
    // Settings
    'settings.title': 'Einstellungen',
    'settings.general': 'Allgemein',
    'settings.theme': 'Theme',
    'settings.language': 'Sprache',
    'settings.autoSave': 'Generierte Bilder automatisch speichern',
    'settings.notifications': 'Benachrichtigungen aktivieren',
    'settings.aiService': 'KI-Service-Konfiguration',
    'settings.primaryService': 'Primärer KI-Service',
    'settings.civitaiNote': 'CivitAI bietet Zugang zu Tausenden von Community-Modellen',
    'settings.generationDefaults': 'Standard-Generierungseinstellungen',
    'settings.defaultSampler': 'Standard-Sampler',
    'settings.defaultSteps': 'Standard-Schritte',
    'settings.defaultCfgScale': 'Standard-CFG-Skala',
    'settings.maxBatchSize': 'Maximale Batch-Größe',
    'settings.storage': 'Speicher',
    'settings.modelsDirectory': 'Modell-Verzeichnis',
    'settings.outputDirectory': 'Ausgabe-Verzeichnis',
    'settings.maxStorage': 'Maximaler Speicher (GB)',
    'settings.autoCleanup': 'Automatische Bereinigung temporärer Dateien',
    'settings.save': 'Einstellungen Speichern',
    'settings.reset': 'Auf Standard Zurücksetzen',
    
    // Common
    'common.loading': 'Laden...',
    'common.error': 'Fehler',
    'common.success': 'Erfolg',
    'common.cancel': 'Abbrechen',
    'common.confirm': 'Bestätigen',
    'common.download': 'Herunterladen',
    'common.copy': 'Kopieren',
    'common.delete': 'Löschen',
    'common.edit': 'Bearbeiten',
    'common.save': 'Speichern',
    'common.browse': 'Durchsuchen',
    'common.test': 'Testen',
    'common.active': 'Aktiv',
    'common.inactive': 'Inaktiv',
    'common.installed': 'Installiert',
    'common.completed': 'Abgeschlossen',
    'common.pending': 'Ausstehend',
    'common.failed': 'Fehlgeschlagen',
  }
};

interface LanguageContextType {
  language: string;
  t: (key: string) => string;
  setLanguage: (language: string) => void;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState('en');

  useEffect(() => {
    const settings = settingsService.getSettings();
    setLanguageState(settings.language);

    const unsubscribe = settingsService.subscribe((newSettings) => {
      setLanguageState(newSettings.language);
    });

    return unsubscribe;
  }, []);

  const t = (key: string): string => {
    return translations[language]?.[key] || translations['en']?.[key] || key;
  };

  const setLanguage = (newLanguage: string) => {
    settingsService.updateSettings({ language: newLanguage });
  };

  return (
    <LanguageContext.Provider value={{ language, t, setLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}