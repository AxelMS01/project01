package io.ionic.starter;

import android.content.ContentValues;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.database.sqlite.SQLiteOpenHelper;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONObject;

/** Private on-device catalog. Image files and other app data remain separate. */
@CapacitorPlugin(name = "CatalogDatabase")
public class CatalogDatabasePlugin extends Plugin {
    private SQLiteOpenHelper helper;

    @Override
    public void load() {
        helper = new SQLiteOpenHelper(getContext(), "uma_catalog.db", null, 1) {
            @Override public void onCreate(SQLiteDatabase db) {
                db.execSQL("CREATE TABLE catalog (id INTEGER PRIMARY KEY, position INTEGER NOT NULL, data TEXT NOT NULL)");
                db.execSQL("CREATE TABLE catalog_metadata (id INTEGER PRIMARY KEY CHECK (id = 1), updated_at TEXT NOT NULL)");
            }
            @Override public void onUpgrade(SQLiteDatabase db, int oldVersion, int newVersion) { }
        };
    }

    @PluginMethod
    public void save(PluginCall call) {
        JSArray data = call.getArray("data");
        String timestamp = call.getString("timestamp");
        if (data == null || timestamp == null) {
            call.reject("Faltan datos o fecha del catálogo.");
            return;
        }
        try {
            SQLiteDatabase db = helper.getWritableDatabase();
            db.beginTransaction();
            try {
                db.delete("catalog", null, null);
                for (int i = 0; i < data.length(); i++) {
                    JSONObject item = data.getJSONObject(i);
                    ContentValues row = new ContentValues();
                    row.put("id", item.getInt("id"));
                    row.put("position", i);
                    row.put("data", item.toString());
                    db.insertOrThrow("catalog", null, row);
                }
                ContentValues metadata = new ContentValues();
                metadata.put("id", 1);
                metadata.put("updated_at", timestamp);
                db.insertWithOnConflict("catalog_metadata", null, metadata, SQLiteDatabase.CONFLICT_REPLACE);
                db.setTransactionSuccessful();
            } finally { db.endTransaction(); }
            call.resolve();
        } catch (Exception error) { call.reject("No se pudo guardar el catálogo local.", error); }
    }

    @PluginMethod
    public void read(PluginCall call) {
        try {
            SQLiteDatabase db = helper.getReadableDatabase();
            JSObject result = new JSObject();
            try (Cursor meta = db.rawQuery("SELECT updated_at FROM catalog_metadata WHERE id = 1", null)) {
                if (!meta.moveToFirst()) { result.put("found", false); call.resolve(result); return; }
                result.put("timestamp", meta.getString(0));
            }
            JSArray data = new JSArray();
            try (Cursor rows = db.rawQuery("SELECT data FROM catalog ORDER BY position", null)) {
                while (rows.moveToNext()) data.put(new JSONObject(rows.getString(0)));
            }
            result.put("found", true);
            result.put("data", data);
            call.resolve(result);
        } catch (Exception error) { call.reject("No se pudo leer el catálogo local.", error); }
    }

    @PluginMethod
    public void clear(PluginCall call) {
        try {
            SQLiteDatabase db = helper.getWritableDatabase();
            db.beginTransaction();
            try {
                db.delete("catalog", null, null);
                db.delete("catalog_metadata", null, null);
                db.setTransactionSuccessful();
            } finally { db.endTransaction(); }
            call.resolve();
        } catch (Exception error) { call.reject("No se pudo limpiar el catálogo local.", error); }
    }
}
