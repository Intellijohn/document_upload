import { useEffect } from 'react';
import Header from './components/Header.jsx';
import HeroSection from './components/HeroSection.jsx';
import UploadCard from './components/UploadCard.jsx';
import BackgroundWaves from './components/BackgroundWaves.jsx';
import { config } from './config.js';

export default function App() {
  // Stop the browser from opening a file that is dropped outside the drop zone.
  useEffect(() => {
    const prevent = (event) => {
      if (event.dataTransfer?.types?.includes('Files')) event.preventDefault();
    };
    window.addEventListener('dragover', prevent);
    window.addEventListener('drop', prevent);
    return () => {
      window.removeEventListener('dragover', prevent);
      window.removeEventListener('drop', prevent);
    };
  }, []);

  return (
    <div className="app">
      <BackgroundWaves />
      <Header
        companyName={config.companyName}
        companySubtitle={config.companySubtitle}
        bannerUrl={config.companyBannerUrl}
      />

      <main className="layout" id="main-content">
        <HeroSection storageName={config.storageName} />
        <UploadCard />
      </main>
    </div>
  );
}
