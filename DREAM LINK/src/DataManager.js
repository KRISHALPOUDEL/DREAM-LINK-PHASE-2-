import React, { useState, useEffect } from 'react';
import { Download, Upload, Database, Trash2, RefreshCw, FileText, HardDrive, AlertTriangle, CheckCircle } from 'lucide-react';
import localStorageService from './localStorage';

const DataManager = ({ isOpen, onClose }) => {
  const [stats, setStats] = useState({});
  const [backups, setBackups] = useState([]);
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [importFile, setImportFile] = useState(null);
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    if (isOpen) {
      loadStats();
      loadBackups();
    }
  }, [isOpen]);

  const loadStats = () => {
    const storageStats = localStorageService.getStorageStats();
    setStats(storageStats);
  };

  const loadBackups = () => {
    const backupList = localStorageService.getBackups();
    setBackups(backupList);
  };

  const exportData = async () => {
    setIsExporting(true);
    try {
      const data = localStorageService.exportAllData();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `dreamlink_backup_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      setMessage({ type: 'success', text: 'Data exported successfully!' });
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to export data: ' + error.message });
    } finally {
      setIsExporting(false);
    }
  };

  const importData = async () => {
    if (!importFile) {
      setMessage({ type: 'error', text: 'Please select a file to import' });
      return;
    }

    setIsImporting(true);
    try {
      const text = await importFile.text();
      const data = JSON.parse(text);
      
      // Validate data structure
      if (!data.version || !data.exportDate) {
        throw new Error('Invalid backup file format');
      }

      const result = localStorageService.importData(data);
      if (result.success) {
        setMessage({ type: 'success', text: 'Data imported successfully! Please refresh the app.' });
        setTimeout(() => window.location.reload(), 2000);
      } else {
        setMessage({ type: 'error', text: result.message });
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to import data: ' + error.message });
    } finally {
      setIsImporting(false);
      setImportFile(null);
    }
  };

  const createBackup = () => {
    try {
      const backupKey = localStorageService.createBackup();
      loadBackups();
      setMessage({ type: 'success', text: 'Backup created successfully!' });
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to create backup: ' + error.message });
    }
  };

  const restoreBackup = (backupKey) => {
    if (window.confirm('Are you sure you want to restore this backup? This will replace all current data.')) {
      try {
        const result = localStorageService.restoreBackup(backupKey);
        if (result.success) {
          setMessage({ type: 'success', text: 'Backup restored successfully! Please refresh the app.' });
          setTimeout(() => window.location.reload(), 2000);
        } else {
          setMessage({ type: 'error', text: result.message });
        }
      } catch (error) {
        setMessage({ type: 'error', text: 'Failed to restore backup: ' + error.message });
      }
    }
  };

  const deleteBackup = (backupKey) => {
    if (window.confirm('Are you sure you want to delete this backup?')) {
      try {
        localStorage.removeItem(backupKey);
        loadBackups();
        setMessage({ type: 'success', text: 'Backup deleted successfully!' });
      } catch (error) {
        setMessage({ type: 'error', text: 'Failed to delete backup: ' + error.message });
      }
    }
  };

  const clearAllData = () => {
    if (window.confirm('Are you sure you want to clear ALL data? This action cannot be undone.')) {
      try {
        localStorageService.clearAllData();
        setMessage({ type: 'success', text: 'All data cleared successfully! Please refresh the app.' });
        setTimeout(() => window.location.reload(), 2000);
      } catch (error) {
        setMessage({ type: 'error', text: 'Failed to clear data: ' + error.message });
      }
    }
  };

  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-gray-800 rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-white">Data Management</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white"
          >
            ✕
          </button>
        </div>

        {/* Message Display */}
        {message.text && (
          <div className={`mb-4 p-3 rounded flex items-center ${
            message.type === 'success' ? 'bg-green-600 text-white' : 'bg-red-600 text-white'
          }`}>
            {message.type === 'success' ? <CheckCircle className="mr-2" /> : <AlertTriangle className="mr-2" />}
            {message.text}
          </div>
        )}

        {/* Storage Statistics */}
        <div className="bg-gray-700 rounded-lg p-4 mb-6">
          <h3 className="text-lg font-semibold text-white mb-3 flex items-center">
            <HardDrive className="mr-2" />
            Storage Statistics
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-red-400">{stats.users || 0}</div>
              <div className="text-sm text-gray-300">Users</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-red-400">{stats.chats || 0}</div>
              <div className="text-sm text-gray-300">Chats</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-red-400">{stats.messages || 0}</div>
              <div className="text-sm text-gray-300">Messages</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-red-400">{formatBytes(stats.totalStorageSize || 0)}</div>
              <div className="text-sm text-gray-300">Storage Used</div>
            </div>
          </div>
        </div>

        {/* Export/Import Section */}
        <div className="bg-gray-700 rounded-lg p-4 mb-6">
          <h3 className="text-lg font-semibold text-white mb-3 flex items-center">
            <FileText className="mr-2" />
            Export & Import
          </h3>
          
          <div className="flex flex-col md:flex-row gap-4">
            <button
              onClick={exportData}
              disabled={isExporting}
              className="flex items-center justify-center px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50"
            >
              <Download className="mr-2" />
              {isExporting ? 'Exporting...' : 'Export Data'}
            </button>

            <div className="flex items-center gap-2">
              <input
                type="file"
                accept=".json"
                onChange={(e) => setImportFile(e.target.files[0])}
                className="hidden"
                id="import-file"
              />
              <label
                htmlFor="import-file"
                className="flex items-center justify-center px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 cursor-pointer"
              >
                <Upload className="mr-2" />
                Select File
              </label>
              <button
                onClick={importData}
                disabled={!importFile || isImporting}
                className="flex items-center justify-center px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
              >
                {isImporting ? 'Importing...' : 'Import Data'}
              </button>
            </div>
          </div>
        </div>

        {/* Local Backups */}
        <div className="bg-gray-700 rounded-lg p-4 mb-6">
          <div className="flex justify-between items-center mb-3">
            <h3 className="text-lg font-semibold text-white flex items-center">
              <Database className="mr-2" />
              Local Backups
            </h3>
            <button
              onClick={createBackup}
              className="flex items-center px-3 py-1 bg-green-600 text-white rounded text-sm hover:bg-green-700"
            >
              <RefreshCw className="mr-1" />
              Create Backup
            </button>
          </div>
          
          {backups.length === 0 ? (
            <p className="text-gray-400 text-center py-4">No backups found</p>
          ) : (
            <div className="space-y-2 max-h-40 overflow-y-auto">
              {backups.map((backup) => (
                <div key={backup.key} className="flex justify-between items-center p-2 bg-gray-600 rounded">
                  <div className="text-sm text-gray-300">
                    {formatDate(backup.date)}
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => restoreBackup(backup.key)}
                      className="px-2 py-1 bg-blue-600 text-white rounded text-xs hover:bg-blue-700"
                    >
                      Restore
                    </button>
                    <button
                      onClick={() => deleteBackup(backup.key)}
                      className="px-2 py-1 bg-red-600 text-white rounded text-xs hover:bg-red-700"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Danger Zone */}
        <div className="bg-red-900 rounded-lg p-4">
          <h3 className="text-lg font-semibold text-white mb-3 flex items-center">
            <AlertTriangle className="mr-2" />
            Danger Zone
          </h3>
          <p className="text-gray-300 text-sm mb-3">
            These actions cannot be undone. Please be careful.
          </p>
          <button
            onClick={clearAllData}
            className="flex items-center px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
          >
            <Trash2 className="mr-2" />
            Clear All Data
          </button>
        </div>
      </div>
    </div>
  );
};

export default DataManager; 