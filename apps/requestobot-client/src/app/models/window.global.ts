export interface WindowWithElectron extends Window {
  settings?: {
    setValue: any;
    getValue: any;
    deleteValue: any;
    openTwitchLogin: (url: string) => any;
    openDirectoryDialog: any;
  };
  login?: {
    openTwitchLogin: (url: string) => any;
  };
  songs?: {
    processSong: any;
    onProcessSongProgress: any;
  };
}
