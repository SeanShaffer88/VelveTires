package com.seanshaffer.velvetires.debug;

public final class AssetPolicyTest {
    private static final java.util.Set<String> ASSETS = new java.util.HashSet<String>(java.util.Arrays.asList("/index.html", "/assets/index-A_b1.js", "/assets/index-a.css"));
    private static int assertions;
    private static void check(boolean condition, String label) {
        assertions++;
        if (!condition) throw new AssertionError(label);
    }
    public static void main(String[] args) {
        check("game/index.html".equals(AssetPolicy.assetPath(AssetPolicy.START, "GET", ASSETS)), "entry document");
        check("game/assets/index-A_b1.js".equals(AssetPolicy.assetPath(AssetPolicy.ORIGIN + "/assets/index-A_b1.js", "GET", ASSETS)), "bundled script");
        check(AssetPolicy.assetPath(AssetPolicy.ORIGIN + "/assets/index-a.css", "GET", ASSETS) != null, "bundled stylesheet");
        for (String url : new String[] {"http://appassets.androidplatform.net/index.html", "https://example.org/index.html", "https://appassets.androidplatform.net.evil/index.html", "https://user@appassets.androidplatform.net/index.html", "https://appassets.androidplatform.net:443/index.html", "file:///index.html", "content://game/index.html", "javascript:alert(1)", "data:text/html,game", "blob:https://appassets.androidplatform.net/a", AssetPolicy.START + "?x=1", AssetPolicy.START + "#x", AssetPolicy.ORIGIN + "/assets/../index.html", AssetPolicy.ORIGIN + "/assets/%2e%2e/index.html", AssetPolicy.ORIGIN + "/assets/a%2f.js", AssetPolicy.ORIGIN + "/assets/a\\b.js", AssetPolicy.ORIGIN + "/assets/a.js/other", AssetPolicy.ORIGIN + "/README.md", AssetPolicy.ORIGIN + "/", "not a URI", ""}) {
            check(AssetPolicy.assetPath(url, "GET", ASSETS) == null, "reject " + url);
        }
        for (String method : new String[] {"POST", "HEAD", "PUT", "get", "", null}) check(AssetPolicy.assetPath(AssetPolicy.START, method, ASSETS) == null, "reject method");
        check(!AssetPolicy.isDocument(AssetPolicy.ORIGIN + "/assets/a.js", "GET", ASSETS), "script is not a document");
        check(AssetPolicy.assetPath(null, "GET", ASSETS) == null, "null address");
        check(AssetPolicy.assetPath(AssetPolicy.ORIGIN + "/assets/unpackaged.js", "GET", ASSETS) == null, "unpackaged asset denied");
        System.out.println("AssetPolicy: " + assertions + " assertions passed");
    }
}
