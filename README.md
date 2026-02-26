# Sitecore Marketplace App - Content Migration

Full setup described at https://confluence.valtech.com/display/GSP/Cloud+Portal+-+Marketplace

## Quickstart
Install NPM packages
```powershell
npm ci
```

Run local environment
```powershell
npm run dev
```

To use the Cloud Portal option (marketplace-app.sitecorecloud.io), open the following page: https://marketplace-app.sitecorecloud.io/cae9dcf6-bb18-4dce-98a9-23e1977d3656?organization=org_DLZHus8Dxa2xVgt8&tenantId=63fa359b-ad5a-47a5-33c8-08dd6193b60b

Open the browser console and run the following script
```js
localStorage.setItem(
  'Sitecore.Marketplace.LocalApps',
  JSON.stringify({
    id: '3537e25e-8cd3-47d8-ba63-fc894bcd9604',
    name: 'Portal Apps',
    type: 'portal',
    url: 'http://localhost:5173',
    iconUrl: 'https://example.com/icon.png',
    resources: [
      {
        resourceId: 'xmcloud',
        tenantId: '18f5a5ca-b7d8-40fe-6fca-08dd7799f193',
        tenantName: 'valtechse1bd12-scmarketpla257c-stage1277',
        tenantDisplayName: 'SC Marketplace / Stage',
        context: {
          live: '1Ons6B8enG4GsWOCa0G4ca',
          preview: '3zRh7Zbm8Msus82IcWIUAC',
        },
      },
      {
        resourceId: 'xmcloud',
        tenantId: '896437e1-fc5f-4338-33ea-08dd6193b60b',
        tenantName: 'valtechse12510-scmarketplae083-dev5d7c',
        tenantDisplayName: 'SC Marketplace / Dev',
        context: {
          live: '2Gnb8XpuLu242uwYUwM4O0',
          preview: 'Xekwrpzx2C0ukk2Yusqgq',
        },
      },
    ],
  })
);
window.location.reload();
```

To use Full Page option (xmapps.sitecorecloud.io) or Page Builder (pages.sitecorecloud.io), open https://xmapps.sitecorecloud.io/mkp-app/cae9dcf6-bb18-4dce-98a9-23e1977d3656?organization=org_DLZHus8Dxa2xVgt8&tenantName=valtechse12510-scmarketplae083-dev5d7c or https://pages.sitecorecloud.io/editor?organization=org_DLZHus8Dxa2xVgt8&tenantName=valtechse12510-scmarketplae083-dev5d7c respectively.
Open the browser console and run the following script:

```js
localStorage.setItem(
  'Sitecore.Marketplace.LocalApps',
  JSON.stringify([
    {
      application: {
        id: '3537e25e-8cd3-47d8-ba63-fc894bcd9604',
        url: 'http://localhost:5173',
        name: 'XMC Apps',
        type: 'extension',
        iconUrl: 'https://example.com/icon.png',
        installationId: '',
        resources: [
          {
            resourceId: 'xmcloud',
            tenantId: '18f5a5ca-b7d8-40fe-6fca-08dd7799f193',
            tenantName: 'valtechse1bd12-scmarketpla257c-stage1277',
            tenantDisplayName: 'SC Marketplace / Stage',
            context: {
              live: '1Ons6B8enG4GsWOCa0G4ca',
              preview: '3zRh7Zbm8Msus82IcWIUAC',
            },
          },
          {
            resourceId: 'xmcloud',
            tenantId: '896437e1-fc5f-4338-33ea-08dd6193b60b',
            tenantName: 'valtechse12510-scmarketplae083-dev5d7c',
            tenantDisplayName: 'SC Marketplace / Dev',
            context: {
              live: '2Gnb8XpuLu242uwYUwM4O0',
              preview: 'Xekwrpzx2C0ukk2Yusqgq',
            },
          },
        ],
      },
    },
  ])
);
window.location.reload();
```


You can now open the Marketplace App within the Sitecore application which will directly render the locally running Vite application.
