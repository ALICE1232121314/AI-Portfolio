package com.rivernote.app;

import android.content.Context;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;

public class NoteStorageHelper {
    private static final String NOTES_FILE = "notes.json";
    private static final String CATEGORIES_FILE = "categories.json";

    public static String readFile(Context context, String filename) {
        File file = new File(context.getFilesDir(), filename);
        if (!file.exists()) return "";
        try (FileInputStream fis = new FileInputStream(file)) {
            byte[] data = new byte[(int) file.length()];
            int read = fis.read(data);
            return new String(data, 0, read, StandardCharsets.UTF_8);
        } catch (IOException e) {
            e.printStackTrace();
            return "";
        }
    }

    public static void writeFile(Context context, String filename, String content) {
        File file = new File(context.getFilesDir(), filename);
        try (FileOutputStream fos = new FileOutputStream(file)) {
            fos.write(content.getBytes(StandardCharsets.UTF_8));
        } catch (IOException e) {
            e.printStackTrace();
        }
    }

    public static String getNotes(Context context) {
        return readFile(context, NOTES_FILE);
    }

    public static void saveNotes(Context context, String notesJson) {
        writeFile(context, NOTES_FILE, notesJson);
    }

    public static String getCategories(Context context) {
        return readFile(context, CATEGORIES_FILE);
    }

    public static void saveCategories(Context context, String categoriesJson) {
        writeFile(context, CATEGORIES_FILE, categoriesJson);
    }
}
