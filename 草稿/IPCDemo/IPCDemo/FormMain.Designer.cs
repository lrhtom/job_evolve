namespace IPCDemo
{
    partial class FormMain
    {
        /// <summary>
        /// 必需的设计器变量。
        /// </summary>
        private System.ComponentModel.IContainer components = null;

        /// <summary>
        /// 清理所有正在使用的资源。
        /// </summary>
        /// <param name="disposing">如果应释放托管资源，为 true；否则为 false。</param>
        protected override void Dispose(bool disposing)
        {
            if (disposing && (components != null))
            {
                components.Dispose();
            }
            base.Dispose(disposing);
        }

        #region Windows 窗体设计器生成的代码

        /// <summary>
        /// 设计器支持所需的方法 - 不要修改
        /// 使用代码编辑器修改此方法的内容。
        /// </summary>
        private void InitializeComponent()
        {
            this.tbLog = new System.Windows.Forms.TextBox();
            this.btnGetDoorStatus = new System.Windows.Forms.Button();
            this.SuspendLayout();
            // 
            // tbLog
            // 
            this.tbLog.Location = new System.Drawing.Point(264, 402);
            this.tbLog.Multiline = true;
            this.tbLog.Name = "tbLog";
            this.tbLog.ScrollBars = System.Windows.Forms.ScrollBars.Both;
            this.tbLog.Size = new System.Drawing.Size(1031, 484);
            this.tbLog.TabIndex = 0;
            this.tbLog.WordWrap = false;
            this.tbLog.TextChanged += new System.EventHandler(this.textBox1_TextChanged);
            // 
            // btnGetDoorStatus
            // 
            this.btnGetDoorStatus.Location = new System.Drawing.Point(634, 292);
            this.btnGetDoorStatus.Name = "btnGetDoorStatus";
            this.btnGetDoorStatus.Size = new System.Drawing.Size(110, 45);
            this.btnGetDoorStatus.TabIndex = 1;
            this.btnGetDoorStatus.Text = "Status";
            this.btnGetDoorStatus.UseVisualStyleBackColor = true;
            this.btnGetDoorStatus.Click += new System.EventHandler(this.btnGetDoorStatus_Click);
            // 
            // FormMain
            // 
            this.AutoScaleDimensions = new System.Drawing.SizeF(12F, 24F);
            this.AutoScaleMode = System.Windows.Forms.AutoScaleMode.Font;
            this.ClientSize = new System.Drawing.Size(1505, 888);
            this.Controls.Add(this.btnGetDoorStatus);
            this.Controls.Add(this.tbLog);
            this.Name = "FormMain";
            this.Text = "hao";
            this.Load += new System.EventHandler(this.FormMain_Load);
            this.ResumeLayout(false);
            this.PerformLayout();

        }

        #endregion

        private System.Windows.Forms.TextBox tbLog;
        private System.Windows.Forms.Button btnGetDoorStatus;
    }
}

