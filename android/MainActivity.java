package org.daanleig.dailysciencedigest;

import android.app.Activity;
import android.content.*;
import android.net.Uri;
import android.os.*;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;

public final class MainActivity extends Activity {
    private static final String ORIGIN="https://appassets.androidplatform.net";
    private static final String DATA="https://daanleig.github.io/DailyScienceDigest/data.json";
    private static final int IMPORT=11, EXPORT=12;
    private WebView view;
    private ValueCallback<Uri[]> selection;
    private String output;
    private boolean local(Uri u){ return ORIGIN.equals(u.getScheme()+"://"+u.getEncodedAuthority()); }
    private boolean page(Uri u){ return local(u) && u.getPath()!=null &&
        u.getPath().matches("/(index|articles|bookmarks|about|terms|policy)\\.html"); }

    @Override protected void onCreate(Bundle state){
        super.onCreate(state);
        FrameLayout frame=new FrameLayout(this);
        view=new WebView(this);
        frame.addView(view);
        if(Build.VERSION.SDK_INT>=30){
            getWindow().setDecorFitsSystemWindows(false);
            frame.setOnApplyWindowInsetsListener((v,w)->{
                android.graphics.Insets i=w.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
                v.setPadding(i.left,i.top,i.right,i.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        setContentView(frame);
        WebSettings settings=view.getSettings();
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setDomStorageEnabled(true);
        settings.setJavaScriptEnabled(true);
        CookieManager.getInstance().setAcceptCookie(false);
        view.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest req){
                Uri u=req.getUrl();
                if(!req.isForMainFrame())return true;
                if(page(u))return false;
                if(!local(u) && ("https".equals(u.getScheme())||"http".equals(u.getScheme()))){
                    try{startActivity(new Intent(Intent.ACTION_VIEW,u).addCategory(Intent.CATEGORY_BROWSABLE));}
                    catch(ActivityNotFoundException e){Toast.makeText(MainActivity.this,"No browser available",Toast.LENGTH_SHORT).show();}
                }
                return true;
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest req){
                Uri u=req.getUrl();
                if(!req.isForMainFrame() && DATA.equals(u.toString()) && "GET".equals(req.getMethod()))return null;
                String path=u.getPath();
                if(local(u) && path!=null && (page(u)||(!req.isForMainFrame() && path.matches("/(style[.]css|script[.]js|config[.]js|src/[a-z0-9-]+[.]mjs)")))){
                    String mime=page(u)?"text/html":path.endsWith(".css")?"text/css":"text/javascript";
                    try{
                        Map<String,String> headers=new HashMap<>();
                        headers.put("Content-Security-Policy","default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src "+DATA+"; img-src 'self' data:; frame-src 'none'; base-uri 'none'; form-action 'none'");
                        headers.put("Cache-Control","no-store");
                        return new WebResourceResponse(mime,"UTF-8",200,"OK",headers,getAssets().open(path.substring(1)));
                    }catch(IOException ignored){}
                }
                return new WebResourceResponse("text/plain","UTF-8",403,"Forbidden",null,new ByteArrayInputStream(new byte[0]));
            }
        });
        view.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> callback,FileChooserParams p){
                if(selection!=null)selection.onReceiveValue(null);
                selection=callback;
                try{startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/json"),IMPORT);}
                catch(ActivityNotFoundException e){selection=null;return false;}
                return true;
            }
        });
        view.addJavascriptInterface(new Exporter(),"DigestFiles");
        if(Build.VERSION.SDK_INT>=33)getOnBackInvokedDispatcher().registerOnBackInvokedCallback(0,this::back);
        if(state==null||view.restoreState(state)==null)view.loadUrl(ORIGIN+"/index.html");
    }
    public final class Exporter {
        @JavascriptInterface public void save(String json){
            runOnUiThread(()->{
                if(output!=null||view==null||!((ORIGIN+"/bookmarks.html").equals(Uri.parse(view.getUrl()).buildUpon().clearQuery().fragment(null).build().toString())))return;
                output=json;
                try{startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType("application/json").putExtra(Intent.EXTRA_TITLE,"daily-science-bookmarks.json"),EXPORT);}
                catch(ActivityNotFoundException e){output=null;failure();}
            });
        }
    }
    private void failure(){runOnUiThread(()->Toast.makeText(this,"Could not export bookmarks",Toast.LENGTH_LONG).show());}
    @Override protected void onActivityResult(int request,int result,Intent data){
        super.onActivityResult(request,result,data);
        Uri u=result==RESULT_OK && data!=null?data.getData():null;
        if(u!=null && !"content".equals(u.getScheme()))u=null;
        if(request==IMPORT && selection!=null){
            selection.onReceiveValue(u==null?null:new Uri[]{u}); selection=null;
        }else if(request==EXPORT){
            final String json=output;output=null;
            final Uri dest=u;
            if(dest!=null && json!=null)new Thread(()->{
                try(OutputStream stream=getContentResolver().openOutputStream(dest,"wt")){
                    if(stream==null)throw new IOException();
                    stream.write(json.getBytes(StandardCharsets.UTF_8));
                }catch(IOException|RuntimeException e){failure();}
            }).start();
        }
    }
    private void back(){if(view.canGoBack())view.goBack();else finish();}
    @Override public void onBackPressed(){back();}
    @Override protected void onSaveInstanceState(Bundle b){super.onSaveInstanceState(b);view.saveState(b);}
    @Override protected void onDestroy(){
        if(selection!=null)selection.onReceiveValue(null);
        view.removeJavascriptInterface("DigestFiles");view.destroy();view=null;super.onDestroy();
    }
}
