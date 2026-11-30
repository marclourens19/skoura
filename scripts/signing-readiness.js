"use strict";

const AZURE_KEYS = [
  "SKOURA_AZURE_PUBLISHER",
  "SKOURA_AZURE_ENDPOINT",
  "SKOURA_AZURE_CERTIFICATE_PROFILE",
  "SKOURA_AZURE_SIGNING_ACCOUNT"
];

function present(environment, key) {
  return typeof environment[key] === "string" && environment[key].trim().length > 0;
}

function signingConfiguration(environment = process.env) {
  const configuredAzureKeys = AZURE_KEYS.filter((key) => present(environment, key));
  if (configuredAzureKeys.length && configuredAzureKeys.length !== AZURE_KEYS.length) {
    const missing = AZURE_KEYS.filter((key) => !configuredAzureKeys.includes(key));
    throw new Error(`Azure signing is incomplete. Missing: ${missing.join(", ")}`);
  }

  const hasAzure = configuredAzureKeys.length === AZURE_KEYS.length;
  const hasCertificate = present(environment, "WIN_CSC_LINK");
  if (hasAzure && hasCertificate) {
    throw new Error("Configure either WIN_CSC_LINK or Azure Trusted Signing, not both.");
  }

  if (hasAzure) return { ready: true, method: "azure", azureKeys: [...AZURE_KEYS] };
  if (hasCertificate) return { ready: true, method: "certificate" };
  return { ready: false, method: null };
}

function assertSigningReady(environment = process.env) {
  const configuration = signingConfiguration(environment);
  if (!configuration.ready) {
    throw new Error(
      "Signed release credentials are missing. Configure WIN_CSC_LINK (and WIN_CSC_KEY_PASSWORD when required) " +
      `or all Azure Trusted Signing values: ${AZURE_KEYS.join(", ")}.`
    );
  }
  return configuration;
}

module.exports = { AZURE_KEYS, signingConfiguration, assertSigningReady };
