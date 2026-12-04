package com.seanshaffer.velvetires.debug;

import java.net.URI;
import java.net.URISyntaxException;
import java.util.Set;

/** Pure allowlist shared by top-level navigation and request interception. */
public final class AssetPolicy {
    public static final String ORIGIN = "https://appassets.androidplatform.net";
    public static final String START = ORIGIN + "/index.html";
    private AssetPolicy() {}

    public static String assetPath(String address, String method, Set<String> packagedPaths) {
        if (!"GET".equals(method) || address == null || address.length() > 512) return null;
        try {
            URI uri = new URI(address);
            if (!"https".equals(uri.getScheme()) || !"appassets.androidplatform.net".equals(uri.getRawAuthority())
                    || uri.getRawQuery() != null || uri.getRawFragment() != null) return null;
            String path = uri.getRawPath();
            if ("/index.html".equals(path) && packagedPaths.contains(path)) return "game/index.html";
            if (path != null && path.matches("/assets/[A-Za-z0-9_-][A-Za-z0-9_.-]*\\.(js|css)")
                    && !path.contains("..") && packagedPaths.contains(path)) return "game" + path;
        } catch (URISyntaxException ignored) {
            // Invalid input is blocked, never delegated to WebView's network loader.
        }
        return null;
    }

    public static boolean isDocument(String address, String method, Set<String> packagedPaths) {
        return "game/index.html".equals(assetPath(address, method, packagedPaths));
    }
}
