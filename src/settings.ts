import { App, PluginSettingTab, Setting } from "obsidian";
import type HighlightTodayPlugin from "./main";

export interface HighlightTodaySettings {
  dateFormat: string;
}

export const DEFAULT_SETTINGS: HighlightTodaySettings = {
  dateFormat: "YYYY-MM-DD"
};

export class HighlightTodaySettingTab extends PluginSettingTab {
  plugin: HighlightTodayPlugin;

  constructor(app: App, plugin: HighlightTodayPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    new Setting(containerEl)
      .setName("Date format")
      .setDesc(`What format of date would you like to match? (eg: "YYYY-MM-DD"). Uses moment.js formatting.`)
      .addText((text) =>
        text
          .setPlaceholder("YYYY-MM-DD")
          .setValue(this.plugin.settings.dateFormat)
          .onChange(async (value) => {
            this.plugin.settings.dateFormat = value || "YYYY-MM-DD";
            await this.plugin.saveSettings();
            this.plugin.refreshEditors();
          })
      );
  }
}