import SystemSettings from "../models/SystemSettings.js";

export const getSettings = async (req, res) => {
  try {
    let settings = await SystemSettings.findOne();

    if (!settings) {
      settings = new SystemSettings();
      await settings.save();
    }

    res.json({
      success: true,
      settings,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch settings",
      error: err.message,
    });
  }
};

export const updateSettings = async (req, res) => {
  try {
    let settings = await SystemSettings.findOne();

    if (!settings) {
      settings = new SystemSettings();
    }

    const {
      companyName,
      companyEmail,
      companyPhone,
      companyAddress,
      platformDescription,
      currency,
      timezone,
      maintenanceMode,
      maintenanceMessage,
      maxUploadSize,
      lowStockThreshold,
      passwordPolicy,
      twoFactorAuthRequired,
      allowRegistration,
      approvalRequiredForNewUsers,
    } = req.body;

    if (companyName) settings.companyName = companyName;
    if (companyEmail) settings.companyEmail = companyEmail;
    if (companyPhone) settings.companyPhone = companyPhone;
    if (companyAddress) settings.companyAddress = companyAddress;
    if (platformDescription) settings.platformDescription = platformDescription;
    if (currency) settings.currency = currency;
    if (timezone) settings.timezone = timezone;
    if (maintenanceMode !== undefined) settings.maintenanceMode = maintenanceMode;
    if (maintenanceMessage) settings.maintenanceMessage = maintenanceMessage;
    if (maxUploadSize) settings.maxUploadSize = maxUploadSize;
    if (lowStockThreshold) settings.lowStockThreshold = lowStockThreshold;
    if (passwordPolicy) settings.passwordPolicy = { ...settings.passwordPolicy, ...passwordPolicy };
    if (twoFactorAuthRequired !== undefined) settings.twoFactorAuthRequired = twoFactorAuthRequired;
    if (allowRegistration !== undefined) settings.allowRegistration = allowRegistration;
    if (approvalRequiredForNewUsers !== undefined) settings.approvalRequiredForNewUsers = approvalRequiredForNewUsers;

    await settings.save();

    res.json({
      success: true,
      message: "Settings updated successfully",
      settings,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Failed to update settings",
      error: err.message,
    });
  }
};

export const updateSMTPSettings = async (req, res) => {
  try {
    let settings = await SystemSettings.findOne();

    if (!settings) {
      settings = new SystemSettings();
    }

    const { smtpHost, smtpPort, smtpUsername, smtpPassword, smtpFromEmail, smtpFromName } = req.body;

    if (smtpHost) settings.smtpHost = smtpHost;
    if (smtpPort) settings.smtpPort = smtpPort;
    if (smtpUsername) settings.smtpUsername = smtpUsername;
    if (smtpPassword) settings.smtpPassword = smtpPassword;
    if (smtpFromEmail) settings.smtpFromEmail = smtpFromEmail;
    if (smtpFromName) settings.smtpFromName = smtpFromName;

    await settings.save();

    res.json({
      success: true,
      message: "SMTP settings updated successfully",
      settings,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Failed to update SMTP settings",
      error: err.message,
    });
  }
};

export const updateBrandingSettings = async (req, res) => {
  try {
    let settings = await SystemSettings.findOne();

    if (!settings) {
      settings = new SystemSettings();
    }

    const { companyName, companyLogo, companyEmail, companyPhone } = req.body;

    if (companyName) settings.companyName = companyName;
    if (companyLogo) settings.companyLogo = companyLogo;
    if (companyEmail) settings.companyEmail = companyEmail;
    if (companyPhone) settings.companyPhone = companyPhone;

    await settings.save();

    res.json({
      success: true,
      message: "Branding settings updated successfully",
      settings,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Failed to update branding settings",
      error: err.message,
    });
  }
};
