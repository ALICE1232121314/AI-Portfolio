package com.rivernote.app;

import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Rect;
import android.util.AttributeSet;
import androidx.appcompat.widget.AppCompatEditText;

public class LinedEditText extends AppCompatEditText {
    private Rect mRect;
    private Paint mPaint;

    public LinedEditText(Context context, AttributeSet attrs) {
        super(context, attrs);
        mRect = new Rect();
        mPaint = new Paint();
        mPaint.setStyle(Paint.Style.STROKE);
        mPaint.setStrokeWidth(1.5f);
        // 使用淡灰色绘制横线，显得极简文艺
        mPaint.setColor(0xFFE5E7EB);
    }

    @Override
    protected void onDraw(Canvas canvas) {
        int count = getLineCount();
        Rect r = mRect;
        Paint paint = mPaint;

        // 根据暗色/亮色主题微调横线颜色
        int textColor = getCurrentTextColor();
        if ((textColor & 0x00FFFFFF) > 0x00808080) {
            // 暗色模式：使用较暗的线
            paint.setColor(0xFF374151);
        } else {
            // 亮色模式：使用较淡的线
            paint.setColor(0xFFE5E7EB);
        }

        // 绘制已有文字的每一行底部的线
        for (int i = 0; i < count; i++) {
            int baseline = getLineBounds(i, r);
            canvas.drawLine(r.left, baseline + 12, r.right, baseline + 12, paint);
        }

        // 如果文字行数较少，继续绘制空白的横线填满整个输入区域，维持信纸质感
        int height = getHeight();
        int lineHeight = getLineHeight();
        int maxLines = height / lineHeight;

        for (int i = count; i < maxLines + 10; i++) {
            int baseline = r.bottom + (i - count + 1) * lineHeight;
            canvas.drawLine(r.left, baseline - lineHeight + 12, r.right, baseline - lineHeight + 12, paint);
        }

        super.onDraw(canvas);
    }
}
