package com.rivernote.app;

import android.animation.Animator;
import android.animation.AnimatorListenerAdapter;
import android.animation.ValueAnimator;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.graphics.PixelFormat;
import android.os.Build;
import android.os.IBinder;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.provider.Settings;
import android.view.Gravity;
import android.view.LayoutInflater;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.view.animation.DecelerateInterpolator;
import android.view.animation.OvershootInterpolator;
import android.view.inputmethod.InputMethodManager;
import android.widget.ArrayAdapter;
import android.widget.Button;
import android.widget.EditText;
import android.widget.Spinner;
import android.widget.Toast;

import androidx.cardview.widget.CardView;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;

public class FloatingWindowService extends Service {
    public static volatile boolean isRunning = false;
    private boolean stopping;

    private WindowManager windowManager;
    private View ballView;
    private View panelView;

    private WindowManager.LayoutParams ballParams;
    private WindowManager.LayoutParams panelParams;

    private boolean isPanelExpanded = false;
    private int screenWidth;
    private int screenHeight;
    private int ballSize;   // 高度
    private int ballWidth;  // 宽度 (触摸热区)

    // 分类结构数据
    private List<String> categoryNames = new ArrayList<>();
    private List<String> categoryIds = new ArrayList<>();

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public void onCreate() {
        super.onCreate();
        if (!canShowOverlay()) return;
        windowManager = (WindowManager) getSystemService(WINDOW_SERVICE);

        // 计算屏幕大小与悬浮蓝条尺寸
        screenWidth = windowManager.getDefaultDisplay().getWidth();
        screenHeight = windowManager.getDefaultDisplay().getHeight();

        ballSize = dpToPx(56);  // 小蓝条的高度 56dp
        ballWidth = dpToPx(14); // 小蓝条整体宽度 (加了一点两边透明 Padding 作为热区)

        setupBallView();
        setupPanelView();
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null) {
            stopOverlay();
        } else if (!isRunning) {
            isRunning = attachOverlay(ballView, ballParams);
        }
        return START_NOT_STICKY;
    }

    @Override
    public void onDestroy() {
        stopping = true;
        isRunning = false;
        removeOverlay(ballView);
        removeOverlay(panelView);
        super.onDestroy();
    }

    private void stopOverlay() {
        if (stopping) return;
        stopping = true;
        isRunning = false;
        stopSelf();
    }

    private boolean canShowOverlay() {
        if (stopping) return false;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && !Settings.canDrawOverlays(this)) {
            stopOverlay();
            return false;
        }
        return true;
    }

    // 权限或窗口令牌可能在检查后失效，停止服务并阻止动画回调重新挂载窗口。
    private boolean changeWindow(Runnable change) {
        try {
            change.run();
            return true;
        } catch (WindowManager.BadTokenException | WindowManager.InvalidDisplayException
                | SecurityException | IllegalArgumentException | IllegalStateException e) {
            stopOverlay();
            return false;
        }
    }

    private boolean attachOverlay(View view, WindowManager.LayoutParams params) {
        return canShowOverlay() && changeWindow(() -> windowManager.addView(view, params));
    }

    private void updateOverlay(View view, WindowManager.LayoutParams params) {
        if (!stopping && view.getParent() != null) {
            changeWindow(() -> windowManager.updateViewLayout(view, params));
        }
    }

    private boolean removeOverlay(View view) {
        return view == null || view.getParent() == null || changeWindow(() -> windowManager.removeView(view));
    }

    // --- 1. 创建并设置悬浮小蓝条 ---
    private void setupBallView() {
        ballView = LayoutInflater.from(this).inflate(R.layout.layout_floating_ball, null);

        int layoutType;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            layoutType = WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY;
        } else {
            layoutType = WindowManager.LayoutParams.TYPE_PHONE;
        }

        ballParams = new WindowManager.LayoutParams(
                ballWidth,
                ballSize,
                layoutType,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
                PixelFormat.TRANSLUCENT
        );

        ballParams.gravity = Gravity.TOP | Gravity.LEFT;
        // 初始位置放置在屏幕最右侧，紧贴边缘
        ballParams.x = screenWidth - ballWidth;
        ballParams.y = (int) (screenHeight * 0.6);

        // 设置触摸与拖拽拦截监听
        ballView.setOnTouchListener(new View.OnTouchListener() {
            private int initialX;
            private int initialY;
            private float initialTouchX;
            private float initialTouchY;
            private long touchStartTime;

            @Override
            public boolean onTouch(View v, MotionEvent event) {
                switch (event.getAction()) {
                    case MotionEvent.ACTION_DOWN:
                        touchStartTime = System.currentTimeMillis();
                        initialX = ballParams.x;
                        initialY = ballParams.y;
                        initialTouchX = event.getRawX();
                        initialTouchY = event.getRawY();
                        return true;

                    case MotionEvent.ACTION_MOVE:
                        float dx = event.getRawX() - initialTouchX;
                        float dy = event.getRawY() - initialTouchY;

                        ballParams.x = (int) (initialX + dx);
                        ballParams.y = (int) (initialY + dy);

                        // 左右边界严格限制，贴在边缘
                        if (ballParams.x < 0) ballParams.x = 0;
                        if (ballParams.x > screenWidth - ballWidth) ballParams.x = screenWidth - ballWidth;
                        if (ballParams.y < 50) ballParams.y = 50;
                        if (ballParams.y > screenHeight - ballSize - 50) ballParams.y = screenHeight - ballSize - 50;

                        updateOverlay(ballView, ballParams);
                        return true;

                    case MotionEvent.ACTION_UP:
                        long duration = System.currentTimeMillis() - touchStartTime;
                        float diffX = Math.abs(event.getRawX() - initialTouchX);
                        float diffY = Math.abs(event.getRawY() - initialTouchY);

                        if (duration < 250 && diffX < 8 && diffY < 8) {
                            // 点击动作 -> 播放弹性缩放微动画，然后再展开面板
                            ballView.animate()
                                    .scaleX(1.3f)
                                    .scaleY(1.3f)
                                    .setDuration(180)
                                    .setInterpolator(new OvershootInterpolator(2.0f))
                                    .withEndAction(new Runnable() {
                                        @Override
                                        public void run() {
                                            ballView.setScaleX(1.0f);
                                            ballView.setScaleY(1.0f);
                                            expandPanel();
                                        }
                                    })
                                    .start();
                        } else {
                            // 拖动完毕 -> 触发平滑边缘吸附
                            snapBallToNearestEdge();
                        }
                        return true;
                }
                return false;
            }
        });
    }

    // --- 2. 创建悬浮输入面板 ---
    private void setupPanelView() {
        panelView = LayoutInflater.from(this).inflate(R.layout.layout_floating_panel, null);

        int layoutType;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            layoutType = WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY;
        } else {
            layoutType = WindowManager.LayoutParams.TYPE_PHONE;
        }

        // 展开面板时再移除 FLAG_NOT_FOCUSABLE 并唤起软键盘
        panelParams = new WindowManager.LayoutParams(
                dpToPx(320),
                WindowManager.LayoutParams.WRAP_CONTENT,
                layoutType,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN | WindowManager.LayoutParams.FLAG_WATCH_OUTSIDE_TOUCH,
                PixelFormat.TRANSLUCENT
        );
        panelParams.gravity = Gravity.TOP | Gravity.LEFT;
        // 初始放置于屏幕正中心
        panelParams.x = (screenWidth - dpToPx(320)) / 2;
        panelParams.y = (screenHeight - dpToPx(300)) / 2;
        panelParams.softInputMode = WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE | WindowManager.LayoutParams.SOFT_INPUT_STATE_ALWAYS_VISIBLE;

        final CardView cardView = panelView.findViewById(R.id.floating_card);
        cardView.setOnClickListener(null);

        // 保存按钮
        Button btnSave = panelView.findViewById(R.id.btn_save_note);
        final EditText etTitle = panelView.findViewById(R.id.et_note_title);
        final EditText etContent = panelView.findViewById(R.id.et_note_content);
        final Spinner spinner = panelView.findViewById(R.id.spinner_categories);

        btnSave.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                String text = etContent.getText().toString().trim();
                if (text.isEmpty()) {
                    Toast.makeText(FloatingWindowService.this, "输入内容不能为空", Toast.LENGTH_SHORT).show();
                    return;
                }

                String selectedCatId = null;
                int pos = spinner.getSelectedItemPosition();
                if (pos > 0 && pos < categoryIds.size()) {
                    selectedCatId = categoryIds.get(pos);
                }

                String title = etTitle.getText().toString().trim();
                saveNoteToLocal(title, text, selectedCatId);
                etTitle.setText("");
                etContent.setText("");
                collapsePanel();
            }
        });

        // 点击输入框时动态抢占 Window 焦点以成功呼出软键盘
        View.OnTouchListener focusTouchListener = new View.OnTouchListener() {
            @Override
            public boolean onTouch(final View v, MotionEvent event) {
                if (event.getAction() == MotionEvent.ACTION_DOWN) {
                    boolean changed = false;
                    if ((panelParams.flags & WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE) != 0) {
                        panelParams.flags &= ~WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE;
                        changed = true;
                    }
                    if ((panelParams.flags & WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL) != 0) {
                        panelParams.flags &= ~WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL;
                        changed = true;
                    }
                    if (changed) {
                        updateOverlay(panelView, panelParams);
                    }
                    v.requestFocus();
                } else if (event.getAction() == MotionEvent.ACTION_UP) {
                    v.postDelayed(new Runnable() {
                        @Override
                        public void run() {
                            if (stopping || !isPanelExpanded) return;
                            InputMethodManager imm = (InputMethodManager) getSystemService(Context.INPUT_METHOD_SERVICE);
                            if (imm != null) {
                                imm.showSoftInput(v, InputMethodManager.SHOW_IMPLICIT);
                            }
                        }
                    }, 100);
                }
                return false;
            }
        };
        etTitle.setOnTouchListener(focusTouchListener);
        etContent.setOnTouchListener(focusTouchListener);

        // --- 核心手势监听：支持拖动窗口改变位置，且向右滑动可折叠退出 ---
        cardView.setOnTouchListener(new View.OnTouchListener() {
            private int initialWindowX;
            private int initialWindowY;
            private float startTouchX;
            private float startTouchY;
            private boolean isSwipingRight = false;
            private boolean isDraggingWindow = false;

            @Override
            public boolean onTouch(View v, MotionEvent event) {
                switch (event.getAction()) {
                    case MotionEvent.ACTION_DOWN:
                        // 智能焦点穿透：如果触摸点在输入框、Spinner或保存按钮内部，直接不拦截触摸，交由子 View 正常处理
                        if (isTouchInsideView(etTitle, event) ||
                            isTouchInsideView(etContent, event) ||
                            isTouchInsideView(spinner, event) ||
                            isTouchInsideView(btnSave, event)) {
                            return false;
                        }

                        // 用户触摸了卡片空白处准备移动卡片，此时我们主动归还 Window 焦点，并收起软键盘
                        restoreWindowNoFocus();
                        InputMethodManager imm = (InputMethodManager) getSystemService(Context.INPUT_METHOD_SERVICE);
                        if (imm != null) {
                            imm.hideSoftInputFromWindow(etContent.getWindowToken(), 0);
                        }

                        startTouchX = event.getRawX();
                        startTouchY = event.getRawY();
                        initialWindowX = panelParams.x;
                        initialWindowY = panelParams.y;
                        isSwipingRight = false;
                        isDraggingWindow = false;
                        return true;

                    case MotionEvent.ACTION_MOVE:
                        float dx = event.getRawX() - startTouchX;
                        float dy = event.getRawY() - startTouchY;

                        if (!isSwipingRight && !isDraggingWindow) {
                            if (Math.hypot(dx, dy) > 10) {
                                // 若为横向右滑，判定为滑出退出；若为上下或左滑，判定为窗口拖拽
                                if (dx > 0 && dx > Math.abs(dy) * 1.5f) {
                                    isSwipingRight = true;
                                } else {
                                    isDraggingWindow = true;
                                }
                            }
                        }

                        if (isSwipingRight) {
                            cardView.setTranslationX(dx);
                            float alpha = 1.0f - (dx / (float) cardView.getWidth() * 0.5f);
                            cardView.setAlpha(Math.max(0.5f, alpha));
                        } else if (isDraggingWindow) {
                            panelParams.x = (int) (initialWindowX + dx);
                            panelParams.y = (int) (initialWindowY + dy);

                            // 拖动边界约束
                            if (panelParams.x < 0) panelParams.x = 0;
                            if (panelParams.x > screenWidth - dpToPx(320)) panelParams.x = screenWidth - dpToPx(320);
                            if (panelParams.y < 50) panelParams.y = 50;
                            if (panelParams.y > screenHeight - cardView.getHeight() - 50) {
                                panelParams.y = screenHeight - cardView.getHeight() - 50;
                            }
                            updateOverlay(panelView, panelParams);
                        }
                        return true;

                    case MotionEvent.ACTION_UP:
                        if (isSwipingRight) {
                            float dxUp = event.getRawX() - startTouchX;
                            if (dxUp > cardView.getWidth() / 3.0f) {
                                animateCardSlideOut(cardView);
                            } else {
                                animateCardReset(cardView);
                            }
                            return true;
                        }
                        if (isDraggingWindow) {
                            return true;
                        }
                        v.performClick();
                        break;
                }
                return false;
            }
        });
    }

    // --- 3. 丝滑回弹与贴边物理动效 (Snapping & Animations) ---
    private void snapBallToNearestEdge() {
        int currentX = ballParams.x;
        // 计算吸附点：直接贴在最边缘 0 或 screenWidth - ballWidth
        final int targetX = (currentX + ballWidth / 2 < screenWidth / 2)
                ? 0
                : screenWidth - ballWidth;

        ValueAnimator animator = ValueAnimator.ofInt(currentX, targetX);
        animator.setDuration(350);
        // 使用减速差值器实现自然阻尼
        animator.setInterpolator(new DecelerateInterpolator(1.5f));
        animator.addUpdateListener(new ValueAnimator.AnimatorUpdateListener() {
            @Override
            public void onAnimationUpdate(ValueAnimator animation) {
                ballParams.x = (int) animation.getAnimatedValue();
                updateOverlay(ballView, ballParams);
            }
        });
        animator.start();
    }

    private void expandPanel() {
        if (stopping || isPanelExpanded || !removeOverlay(ballView)) return;
        loadCategories();

        // 每次打开时，重新将面板位置重置到屏幕正中央，并动态给予窗口焦点以备弹出输入法
        // 移除 FLAG_NOT_FOCUSABLE 和 FLAG_NOT_TOUCH_MODAL，使其成为一个获得完全焦点的 modal 窗口
        panelParams.flags &= ~WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE;
        panelParams.flags &= ~WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL;
        panelParams.x = (screenWidth - dpToPx(320)) / 2;
        panelParams.y = (screenHeight - dpToPx(300)) / 2;

        // 添加输入面板
        if (!attachOverlay(panelView, panelParams)) return;
        isPanelExpanded = true;

        // 重置 Card 状态与执行进入弹簧动画 (Spring Animation)
        final CardView cardView = panelView.findViewById(R.id.floating_card);
        cardView.setTranslationX(0);
        cardView.setAlpha(1.0f);
        cardView.setScaleX(0.7f);
        cardView.setScaleY(0.7f);

        // 利用 OvershootInterpolator 模拟弹簧回弹进入
        cardView.animate()
                .scaleX(1.0f)
                .scaleY(1.0f)
                .setDuration(400)
                .setInterpolator(new OvershootInterpolator(1.2f))
                .start();

        // 自动聚焦并拉起软键盘
        final EditText etContent = panelView.findViewById(R.id.et_note_content);
        etContent.postDelayed(new Runnable() {
            @Override
            public void run() {
                if (stopping || !isPanelExpanded) return;
                etContent.requestFocus();
                InputMethodManager imm = (InputMethodManager) getSystemService(Context.INPUT_METHOD_SERVICE);
                if (imm != null) {
                    imm.showSoftInput(etContent, InputMethodManager.SHOW_IMPLICIT);
                }
            }
        }, 300);
    }

    private void collapsePanel() {
        if (stopping || !isPanelExpanded) return;
        isPanelExpanded = false;

        // 关闭软键盘并释放窗口焦点
        final EditText etContent = panelView.findViewById(R.id.et_note_content);
        InputMethodManager imm = (InputMethodManager) getSystemService(Context.INPUT_METHOD_SERVICE);
        if (imm != null) {
            imm.hideSoftInputFromWindow(etContent.getWindowToken(), 0);
            if (imm.isActive()) {
                imm.toggleSoftInput(0, InputMethodManager.HIDE_NOT_ALWAYS);
            }
        }
        restoreWindowNoFocus();

        // 缩放淡出收起动画
        final CardView cardView = panelView.findViewById(R.id.floating_card);
        cardView.animate()
                .scaleX(0.7f)
                .scaleY(0.7f)
                .alpha(0.0f)
                .setDuration(250)
                .setInterpolator(new DecelerateInterpolator())
                .setListener(new AnimatorListenerAdapter() {
                    @Override
                    public void onAnimationEnd(Animator animation) {
                        cardView.animate().setListener(null);
                        if (stopping || !removeOverlay(panelView)) return;
                        // 重新显示小悬浮蓝条，并重新贴边吸附
                        if (attachOverlay(ballView, ballParams)) snapBallToNearestEdge();
                    }
                })
                .start();
    }

    // 手势右滑成功：快速滑出屏幕动画
    private void animateCardSlideOut(final CardView cardView) {
        int width = cardView.getWidth();
        cardView.animate()
                .translationX(width + dpToPx(50))
                .alpha(0.0f)
                .setDuration(300)
                .setInterpolator(new DecelerateInterpolator())
                .setListener(new AnimatorListenerAdapter() {
                    @Override
                    public void onAnimationEnd(Animator animation) {
                        cardView.animate().setListener(null);
                        // 清空输入并折叠关闭
                        EditText etContent = panelView.findViewById(R.id.et_note_content);
                        EditText etTitle = panelView.findViewById(R.id.et_note_title);
                        if (etTitle != null) etTitle.setText("");
                        etContent.setText("");
                        collapsePanel();
                    }
                })
                .start();
    }

    // 滑动撤出失败：卡片回弹重置动画
    private void animateCardReset(final CardView cardView) {
        cardView.animate()
                .translationX(0)
                .alpha(1.0f)
                .setDuration(250)
                .setInterpolator(new OvershootInterpolator(1.4f)) // 弹簧效果复位
                .start();
    }

    // --- 4. 数据读写与马达震动核心逻辑 ---
    private void loadCategories() {
        categoryNames.clear();
        categoryIds.clear();

        categoryNames.add("无分类");
        categoryIds.add(null);

        try {
            String catJsonStr = NoteStorageHelper.getCategories(this);
            if (!catJsonStr.isEmpty()) {
                JSONArray array = new JSONArray(catJsonStr);
                for (int i = 0; i < array.length(); i++) {
                    JSONObject cat = array.getJSONObject(i);
                    categoryNames.add(cat.getString("name"));
                    categoryIds.add(cat.getString("id"));
                }
            }
        } catch (Exception e) {
            e.printStackTrace();
        }

        // 填充 Spinner 适配器
        Spinner spinner = panelView.findViewById(R.id.spinner_categories);
        ArrayAdapter<String> adapter = new ArrayAdapter<>(this,
                android.R.layout.simple_spinner_item, categoryNames);
        adapter.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item);
        spinner.setAdapter(adapter);
    }

    private void saveNoteToLocal(String title, String content, String categoryId) {
        try {
            String notesJsonStr = NoteStorageHelper.getNotes(this);
            JSONArray array;
            if (notesJsonStr.isEmpty()) {
                array = new JSONArray();
            } else {
                array = new JSONArray(notesJsonStr);
            }

            JSONObject newNote = new JSONObject();
            newNote.put("id", "note-" + System.currentTimeMillis());
            newNote.put("title", title);
            newNote.put("content", content);
            newNote.put("categoryId", categoryId);
            newNote.put("createdAt", System.currentTimeMillis());
            newNote.put("updatedAt", System.currentTimeMillis());

            // 将新笔记插入至头部，秒级排序置顶
            JSONArray newArray = new JSONArray();
            newArray.put(newNote);
            for (int i = 0; i < array.length(); i++) {
                newArray.put(array.get(i));
            }

            NoteStorageHelper.saveNotes(this, newArray.toString());
            Toast.makeText(this, "碎片已记下", Toast.LENGTH_SHORT).show();

            // 触发微小震动马达反馈
            vibrateDevice();

        } catch (Exception e) {
            e.printStackTrace();
            Toast.makeText(this, "保存失败：" + e.getMessage(), Toast.LENGTH_SHORT).show();
        }
    }

    private void vibrateDevice() {
        Vibrator vibrator = (Vibrator) getSystemService(VIBRATOR_SERVICE);
        if (vibrator != null && vibrator.hasVibrator()) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                vibrator.vibrate(VibrationEffect.createOneShot(15, VibrationEffect.DEFAULT_AMPLITUDE));
            } else {
                vibrator.vibrate(15);
            }
        }
    }

    private boolean isTouchInsideView(View view, MotionEvent event) {
        if (view == null) return false;
        int[] location = new int[2];
        view.getLocationOnScreen(location);
        float x = event.getRawX();
        float y = event.getRawY();
        return (x >= location[0] && x <= location[0] + view.getWidth() &&
                y >= location[1] && y <= location[1] + view.getHeight());
    }

    // --- 辅助工具方法 ---
    private int dpToPx(int dp) {
        float density = getResources().getDisplayMetrics().density;
        return Math.round(dp * density);
    }

    private void restoreWindowNoFocus() {
        if (panelView != null && panelView.getParent() != null) {
            boolean changed = false;
            if ((panelParams.flags & WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE) == 0) {
                panelParams.flags |= WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE;
                changed = true;
            }
            if ((panelParams.flags & WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL) == 0) {
                panelParams.flags |= WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL;
                changed = true;
            }
            if (changed) {
                updateOverlay(panelView, panelParams);
            }
        }
    }
}
