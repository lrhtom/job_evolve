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
            this.btnOpenA = new System.Windows.Forms.Button();
            this.btnCloseA = new System.Windows.Forms.Button();
            this.btnOpenB = new System.Windows.Forms.Button();
            this.btnCloseB = new System.Windows.Forms.Button();
            this.labelAEnter = new System.Windows.Forms.Label();
            this.labelAExit = new System.Windows.Forms.Label();
            this.labelBEnter = new System.Windows.Forms.Label();
            this.labelBExit = new System.Windows.Forms.Label();
            this.tbLog = new System.Windows.Forms.TextBox();
            this.btnOpenB_0 = new System.Windows.Forms.Button();
            this.btnOpenA_0 = new System.Windows.Forms.Button();
            this.btnGetDoorStatus = new System.Windows.Forms.Button();
            this.btnLED = new System.Windows.Forms.Button();
            this.btnSetPassModel = new System.Windows.Forms.Button();
            this.btnGetPassModel = new System.Windows.Forms.Button();
            this.btnEventMantrap = new System.Windows.Forms.Button();
            this.btnEventBreakIn = new System.Windows.Forms.Button();
            this.cmbLEDGroup = new System.Windows.Forms.ComboBox();
            this.label3 = new System.Windows.Forms.Label();
            this.label4 = new System.Windows.Forms.Label();
            this.cmbLEDStatus = new System.Windows.Forms.ComboBox();
            this.btnAllLED = new System.Windows.Forms.Button();
            this.btnTestLED = new System.Windows.Forms.Button();
            this.btnEventVerificationZone = new System.Windows.Forms.Button();
            this.btnEventSafetyZoneOccupied = new System.Windows.Forms.Button();
            this.btnResetEvent = new System.Windows.Forms.Button();
            this.btnPlayBuzzer = new System.Windows.Forms.Button();
            this.label5 = new System.Windows.Forms.Label();
            this.cmbBuzzer = new System.Windows.Forms.ComboBox();
            this.chkBoxIllegalExit = new System.Windows.Forms.CheckBox();
            this.chkBoxIntrusion = new System.Windows.Forms.CheckBox();
            this.chkBoxFrMode = new System.Windows.Forms.CheckBox();
            this.chkBoxCardless = new System.Windows.Forms.CheckBox();
            this.lblEntryMode = new System.Windows.Forms.Label();
            this.cmbEntryMode = new System.Windows.Forms.ComboBox();
            this.lblFrMode = new System.Windows.Forms.Label();
            this.cmbFrMode = new System.Windows.Forms.ComboBox();
            this.btnFRFailed = new System.Windows.Forms.Button();
            this.chkBoxStop = new System.Windows.Forms.CheckBox();
            this.label6 = new System.Windows.Forms.Label();
            this.label7 = new System.Windows.Forms.Label();
            this.label8 = new System.Windows.Forms.Label();
            this.label9 = new System.Windows.Forms.Label();
            this.btnClearAlarm = new System.Windows.Forms.Button();
            this.btnSendFR = new System.Windows.Forms.Button();
            this.cmbFrWg = new System.Windows.Forms.ComboBox();
            this.btnSetDirect = new System.Windows.Forms.Button();
            this.cmbDirect = new System.Windows.Forms.ComboBox();
            this.groupBox1 = new System.Windows.Forms.GroupBox();
            this.groupBox2 = new System.Windows.Forms.GroupBox();
            this.cbOpenDir = new System.Windows.Forms.ComboBox();
            this.groupBox3 = new System.Windows.Forms.GroupBox();
            this.groupBox4 = new System.Windows.Forms.GroupBox();
            this.cmbFrId = new System.Windows.Forms.ComboBox();
            this.groupBox5 = new System.Windows.Forms.GroupBox();
            this.groupBox6 = new System.Windows.Forms.GroupBox();
            this.groupBox7 = new System.Windows.Forms.GroupBox();
            this.groupBox8 = new System.Windows.Forms.GroupBox();
            this.groupBox1.SuspendLayout();
            this.groupBox2.SuspendLayout();
            this.groupBox3.SuspendLayout();
            this.groupBox4.SuspendLayout();
            this.groupBox5.SuspendLayout();
            this.groupBox6.SuspendLayout();
            this.groupBox7.SuspendLayout();
            this.groupBox8.SuspendLayout();
            this.SuspendLayout();
            // 
            // btnOpenA
            // 
            this.btnOpenA.Font = new System.Drawing.Font("黑体", 12F, System.Drawing.FontStyle.Regular, System.Drawing.GraphicsUnit.Point, ((byte)(134)));
            this.btnOpenA.Location = new System.Drawing.Point(1037, 245);
            this.btnOpenA.Name = "btnOpenA";
            this.btnOpenA.Size = new System.Drawing.Size(134, 35);
            this.btnOpenA.TabIndex = 0;
            this.btnOpenA.Text = "OPEN A Dir 2";
            this.btnOpenA.UseVisualStyleBackColor = true;
            this.btnOpenA.Visible = false;
            this.btnOpenA.Click += new System.EventHandler(this.btnOpenA_Click);
            // 
            // btnCloseA
            // 
            this.btnCloseA.Font = new System.Drawing.Font("黑体", 12F, System.Drawing.FontStyle.Bold, System.Drawing.GraphicsUnit.Point, ((byte)(134)));
            this.btnCloseA.Location = new System.Drawing.Point(13, 65);
            this.btnCloseA.Name = "btnCloseA";
            this.btnCloseA.Size = new System.Drawing.Size(98, 35);
            this.btnCloseA.TabIndex = 1;
            this.btnCloseA.Text = "CLOSE A";
            this.btnCloseA.UseVisualStyleBackColor = true;
            this.btnCloseA.Click += new System.EventHandler(this.btnCloseA_Click);
            // 
            // btnOpenB
            // 
            this.btnOpenB.Font = new System.Drawing.Font("黑体", 12F, System.Drawing.FontStyle.Regular, System.Drawing.GraphicsUnit.Point, ((byte)(134)));
            this.btnOpenB.Location = new System.Drawing.Point(1184, 247);
            this.btnOpenB.Name = "btnOpenB";
            this.btnOpenB.Size = new System.Drawing.Size(134, 33);
            this.btnOpenB.TabIndex = 2;
            this.btnOpenB.Text = "OPEN B Dir 2";
            this.btnOpenB.UseVisualStyleBackColor = true;
            this.btnOpenB.Visible = false;
            this.btnOpenB.Click += new System.EventHandler(this.btnOpenB_Click);
            // 
            // btnCloseB
            // 
            this.btnCloseB.Font = new System.Drawing.Font("黑体", 12F, System.Drawing.FontStyle.Bold, System.Drawing.GraphicsUnit.Point, ((byte)(134)));
            this.btnCloseB.Location = new System.Drawing.Point(118, 66);
            this.btnCloseB.Name = "btnCloseB";
            this.btnCloseB.Size = new System.Drawing.Size(98, 33);
            this.btnCloseB.TabIndex = 3;
            this.btnCloseB.Text = "CLOSE B";
            this.btnCloseB.UseVisualStyleBackColor = true;
            this.btnCloseB.Click += new System.EventHandler(this.btnCloseB_Click);
            // 
            // labelAEnter
            // 
            this.labelAEnter.AutoSize = true;
            this.labelAEnter.Font = new System.Drawing.Font("微软雅黑", 36F, System.Drawing.FontStyle.Bold, System.Drawing.GraphicsUnit.Point, ((byte)(134)));
            this.labelAEnter.ForeColor = System.Drawing.SystemColors.MenuHighlight;
            this.labelAEnter.Location = new System.Drawing.Point(103, 22);
            this.labelAEnter.Name = "labelAEnter";
            this.labelAEnter.Size = new System.Drawing.Size(57, 64);
            this.labelAEnter.TabIndex = 4;
            this.labelAEnter.Text = "0";
            // 
            // labelAExit
            // 
            this.labelAExit.AutoSize = true;
            this.labelAExit.Font = new System.Drawing.Font("微软雅黑", 36F, System.Drawing.FontStyle.Bold, System.Drawing.GraphicsUnit.Point, ((byte)(134)));
            this.labelAExit.ForeColor = System.Drawing.Color.Brown;
            this.labelAExit.Location = new System.Drawing.Point(275, 22);
            this.labelAExit.Name = "labelAExit";
            this.labelAExit.Size = new System.Drawing.Size(57, 64);
            this.labelAExit.TabIndex = 5;
            this.labelAExit.Text = "0";
            // 
            // labelBEnter
            // 
            this.labelBEnter.AutoSize = true;
            this.labelBEnter.Font = new System.Drawing.Font("微软雅黑", 36F, System.Drawing.FontStyle.Bold, System.Drawing.GraphicsUnit.Point, ((byte)(134)));
            this.labelBEnter.ForeColor = System.Drawing.SystemColors.MenuHighlight;
            this.labelBEnter.Location = new System.Drawing.Point(103, 84);
            this.labelBEnter.Name = "labelBEnter";
            this.labelBEnter.Size = new System.Drawing.Size(57, 64);
            this.labelBEnter.TabIndex = 6;
            this.labelBEnter.Text = "0";
            // 
            // labelBExit
            // 
            this.labelBExit.AutoSize = true;
            this.labelBExit.Font = new System.Drawing.Font("微软雅黑", 36F, System.Drawing.FontStyle.Bold, System.Drawing.GraphicsUnit.Point, ((byte)(134)));
            this.labelBExit.ForeColor = System.Drawing.Color.Brown;
            this.labelBExit.Location = new System.Drawing.Point(275, 84);
            this.labelBExit.Name = "labelBExit";
            this.labelBExit.Size = new System.Drawing.Size(57, 64);
            this.labelBExit.TabIndex = 7;
            this.labelBExit.Text = "0";
            // 
            // tbLog
            // 
            this.tbLog.Font = new System.Drawing.Font("微软雅黑", 10F, System.Drawing.FontStyle.Regular, System.Drawing.GraphicsUnit.Point, ((byte)(134)));
            this.tbLog.Location = new System.Drawing.Point(12, 291);
            this.tbLog.Multiline = true;
            this.tbLog.Name = "tbLog";
            this.tbLog.ScrollBars = System.Windows.Forms.ScrollBars.Both;
            this.tbLog.Size = new System.Drawing.Size(1322, 420);
            this.tbLog.TabIndex = 8;
            this.tbLog.WordWrap = false;
            // 
            // btnOpenB_0
            // 
            this.btnOpenB_0.Font = new System.Drawing.Font("黑体", 12F, System.Drawing.FontStyle.Bold, System.Drawing.GraphicsUnit.Point, ((byte)(134)));
            this.btnOpenB_0.Location = new System.Drawing.Point(222, 25);
            this.btnOpenB_0.Name = "btnOpenB_0";
            this.btnOpenB_0.Size = new System.Drawing.Size(98, 33);
            this.btnOpenB_0.TabIndex = 12;
            this.btnOpenB_0.Text = "OPEN B";
            this.btnOpenB_0.UseVisualStyleBackColor = true;
            this.btnOpenB_0.Click += new System.EventHandler(this.btnOpenB_0_Click);
            // 
            // btnOpenA_0
            // 
            this.btnOpenA_0.Font = new System.Drawing.Font("黑体", 12F, System.Drawing.FontStyle.Bold, System.Drawing.GraphicsUnit.Point, ((byte)(134)));
            this.btnOpenA_0.Location = new System.Drawing.Point(118, 24);
            this.btnOpenA_0.Name = "btnOpenA_0";
            this.btnOpenA_0.Size = new System.Drawing.Size(98, 35);
            this.btnOpenA_0.TabIndex = 10;
            this.btnOpenA_0.Text = "OPEN A";
            this.btnOpenA_0.UseVisualStyleBackColor = true;
            this.btnOpenA_0.Click += new System.EventHandler(this.btnOpenA_0_Click);
            // 
            // btnGetDoorStatus
            // 
            this.btnGetDoorStatus.Font = new System.Drawing.Font("黑体", 12F, System.Drawing.FontStyle.Bold, System.Drawing.GraphicsUnit.Point, ((byte)(134)));
            this.btnGetDoorStatus.Location = new System.Drawing.Point(222, 65);
            this.btnGetDoorStatus.Name = "btnGetDoorStatus";
            this.btnGetDoorStatus.Size = new System.Drawing.Size(98, 35);
            this.btnGetDoorStatus.TabIndex = 15;
            this.btnGetDoorStatus.Text = "Status";
            this.btnGetDoorStatus.UseVisualStyleBackColor = true;
            this.btnGetDoorStatus.Click += new System.EventHandler(this.btnGetDoorStatus_Click);
            // 
            // btnLED
            // 
            this.btnLED.Font = new System.Drawing.Font("黑体", 12F, System.Drawing.FontStyle.Bold, System.Drawing.GraphicsUnit.Point, ((byte)(134)));
            this.btnLED.Location = new System.Drawing.Point(162, 67);
            this.btnLED.Name = "btnLED";
            this.btnLED.Size = new System.Drawing.Size(140, 35);
            this.btnLED.TabIndex = 16;
            this.btnLED.Text = "Set LED";
            this.btnLED.UseVisualStyleBackColor = true;
            this.btnLED.Click += new System.EventHandler(this.btnLED_Click);
            // 
            // btnSetPassModel
            // 
            this.btnSetPassModel.Font = new System.Drawing.Font("黑体", 10F, System.Drawing.FontStyle.Bold, System.Drawing.GraphicsUnit.Point, ((byte)(134)));
            this.btnSetPassModel.Location = new System.Drawing.Point(9, 26);
            this.btnSetPassModel.Name = "btnSetPassModel";
            this.btnSetPassModel.Size = new System.Drawing.Size(134, 35);
            this.btnSetPassModel.TabIndex = 17;
            this.btnSetPassModel.Text = "Set Pass Model";
            this.btnSetPassModel.UseVisualStyleBackColor = true;
            this.btnSetPassModel.Click += new System.EventHandler(this.btnSetPassModel_Click);
            // 
            // btnGetPassModel
            // 
            this.btnGetPassModel.Font = new System.Drawing.Font("黑体", 10F, System.Drawing.FontStyle.Bold, System.Drawing.GraphicsUnit.Point, ((byte)(134)));
            this.btnGetPassModel.Location = new System.Drawing.Point(9, 65);
            this.btnGetPassModel.Name = "btnGetPassModel";
            this.btnGetPassModel.Size = new System.Drawing.Size(134, 35);
            this.btnGetPassModel.TabIndex = 18;
            this.btnGetPassModel.Text = "Get Pass Model";
            this.btnGetPassModel.UseVisualStyleBackColor = true;
            this.btnGetPassModel.Click += new System.EventHandler(this.btnGetPassModel_Click);
            // 
            // btnEventMantrap
            // 
            this.btnEventMantrap.Font = new System.Drawing.Font("黑体", 10F, System.Drawing.FontStyle.Bold, System.Drawing.GraphicsUnit.Point, ((byte)(134)));
            this.btnEventMantrap.Location = new System.Drawing.Point(6, 61);
            this.btnEventMantrap.Name = "btnEventMantrap";
            this.btnEventMantrap.Size = new System.Drawing.Size(140, 35);
            this.btnEventMantrap.TabIndex = 19;
            this.btnEventMantrap.Text = "Mantrap";
            this.btnEventMantrap.UseVisualStyleBackColor = true;
            // 
            // btnEventBreakIn
            // 
            this.btnEventBreakIn.Font = new System.Drawing.Font("黑体", 10F, System.Drawing.FontStyle.Bold, System.Drawing.GraphicsUnit.Point, ((byte)(134)));
            this.btnEventBreakIn.Location = new System.Drawing.Point(152, 61);
            this.btnEventBreakIn.Name = "btnEventBreakIn";
            this.btnEventBreakIn.Size = new System.Drawing.Size(140, 35);
            this.btnEventBreakIn.TabIndex = 20;
            this.btnEventBreakIn.Text = "Intrusion";
            this.btnEventBreakIn.UseVisualStyleBackColor = true;
            this.btnEventBreakIn.Click += new System.EventHandler(this.btnEventBreakIn_Click);
            // 
            // cmbLEDGroup
            // 
            this.cmbLEDGroup.DropDownStyle = System.Windows.Forms.ComboBoxStyle.DropDownList;
            this.cmbLEDGroup.FormattingEnabled = true;
            this.cmbLEDGroup.Items.AddRange(new object[] {
            "1",
            "2",
            "3",
            "4",
            "5",
            "6",
            "7",
            "8"});
            this.cmbLEDGroup.Location = new System.Drawing.Point(61, 108);
            this.cmbLEDGroup.Name = "cmbLEDGroup";
            this.cmbLEDGroup.Size = new System.Drawing.Size(95, 20);
            this.cmbLEDGroup.TabIndex = 21;
            this.cmbLEDGroup.SelectedIndexChanged += new System.EventHandler(this.ComboBoxLedStatusGroup);
            // 
            // label3
            // 
            this.label3.AutoSize = true;
            this.label3.Location = new System.Drawing.Point(20, 112);
            this.label3.Name = "label3";
            this.label3.Size = new System.Drawing.Size(35, 12);
            this.label3.TabIndex = 22;
            this.label3.Text = "Group";
            // 
            // label4
            // 
            this.label4.AutoSize = true;
            this.label4.Location = new System.Drawing.Point(162, 112);
            this.label4.Name = "label4";
            this.label4.Size = new System.Drawing.Size(41, 12);
            this.label4.TabIndex = 23;
            this.label4.Text = "Status";
            // 
            // cmbLEDStatus
            // 
            this.cmbLEDStatus.DropDownStyle = System.Windows.Forms.ComboBoxStyle.DropDownList;
            this.cmbLEDStatus.FormattingEnabled = true;
            this.cmbLEDStatus.Location = new System.Drawing.Point(204, 108);
            this.cmbLEDStatus.Name = "cmbLEDStatus";
            this.cmbLEDStatus.Size = new System.Drawing.Size(98, 20);
            this.cmbLEDStatus.TabIndex = 24;
            // 
            // btnAllLED
            // 
            this.btnAllLED.Font = new System.Drawing.Font("黑体", 12F, System.Drawing.FontStyle.Bold, System.Drawing.GraphicsUnit.Point, ((byte)(134)));
            this.btnAllLED.Location = new System.Drawing.Point(162, 26);
            this.btnAllLED.Name = "btnAllLED";
            this.btnAllLED.Size = new System.Drawing.Size(140, 35);
            this.btnAllLED.TabIndex = 25;
            this.btnAllLED.Text = "All LED";
            this.btnAllLED.UseVisualStyleBackColor = true;
            this.btnAllLED.Click += new System.EventHandler(this.btnAllLED_Click);
            // 
            // btnTestLED
            // 
            this.btnTestLED.Font = new System.Drawing.Font("黑体", 12F, System.Drawing.FontStyle.Bold, System.Drawing.GraphicsUnit.Point, ((byte)(134)));
            this.btnTestLED.Location = new System.Drawing.Point(16, 67);
            this.btnTestLED.Name = "btnTestLED";
            this.btnTestLED.Size = new System.Drawing.Size(140, 35);
            this.btnTestLED.TabIndex = 26;
            this.btnTestLED.Text = "Test LED";
            this.btnTestLED.UseVisualStyleBackColor = true;
            this.btnTestLED.Click += new System.EventHandler(this.btnTestLED_Click);
            // 
            // btnEventVerificationZone
            // 
            this.btnEventVerificationZone.Font = new System.Drawing.Font("黑体", 10F, System.Drawing.FontStyle.Bold, System.Drawing.GraphicsUnit.Point, ((byte)(134)));
            this.btnEventVerificationZone.Location = new System.Drawing.Point(6, 20);
            this.btnEventVerificationZone.Name = "btnEventVerificationZone";
            this.btnEventVerificationZone.Size = new System.Drawing.Size(140, 35);
            this.btnEventVerificationZone.TabIndex = 27;
            this.btnEventVerificationZone.Text = "Verif Zone";
            this.btnEventVerificationZone.UseVisualStyleBackColor = true;
            // 
            // btnEventSafetyZoneOccupied
            // 
            this.btnEventSafetyZoneOccupied.Font = new System.Drawing.Font("黑体", 10F, System.Drawing.FontStyle.Bold, System.Drawing.GraphicsUnit.Point, ((byte)(134)));
            this.btnEventSafetyZoneOccupied.Location = new System.Drawing.Point(152, 20);
            this.btnEventSafetyZoneOccupied.Name = "btnEventSafetyZoneOccupied";
            this.btnEventSafetyZoneOccupied.Size = new System.Drawing.Size(140, 35);
            this.btnEventSafetyZoneOccupied.TabIndex = 28;
            this.btnEventSafetyZoneOccupied.Text = "Safety Zone";
            this.btnEventSafetyZoneOccupied.UseVisualStyleBackColor = true;
            // 
            // btnResetEvent
            // 
            this.btnResetEvent.Font = new System.Drawing.Font("黑体", 12F, System.Drawing.FontStyle.Bold, System.Drawing.GraphicsUnit.Point, ((byte)(134)));
            this.btnResetEvent.Location = new System.Drawing.Point(6, 28);
            this.btnResetEvent.Name = "btnResetEvent";
            this.btnResetEvent.Size = new System.Drawing.Size(134, 35);
            this.btnResetEvent.TabIndex = 29;
            this.btnResetEvent.Text = "Reset Event";
            this.btnResetEvent.UseVisualStyleBackColor = true;
            this.btnResetEvent.Click += new System.EventHandler(this.btnResetEvent_Click);
            // 
            // btnPlayBuzzer
            // 
            this.btnPlayBuzzer.Font = new System.Drawing.Font("黑体", 12F, System.Drawing.FontStyle.Bold, System.Drawing.GraphicsUnit.Point, ((byte)(134)));
            this.btnPlayBuzzer.Location = new System.Drawing.Point(6, 24);
            this.btnPlayBuzzer.Name = "btnPlayBuzzer";
            this.btnPlayBuzzer.Size = new System.Drawing.Size(134, 35);
            this.btnPlayBuzzer.TabIndex = 30;
            this.btnPlayBuzzer.Text = "Play Buzzer";
            this.btnPlayBuzzer.UseVisualStyleBackColor = true;
            this.btnPlayBuzzer.Click += new System.EventHandler(this.btnPlayBuzzer_Click);
            // 
            // label5
            // 
            this.label5.AutoSize = true;
            this.label5.Location = new System.Drawing.Point(151, 35);
            this.label5.Name = "label5";
            this.label5.Size = new System.Drawing.Size(41, 12);
            this.label5.TabIndex = 31;
            this.label5.Text = "Buzzer";
            // 
            // cmbBuzzer
            // 
            this.cmbBuzzer.DropDownStyle = System.Windows.Forms.ComboBoxStyle.DropDownList;
            this.cmbBuzzer.FormattingEnabled = true;
            this.cmbBuzzer.Items.AddRange(new object[] {
            "0",
            "1",
            "2",
            "3",
            "4",
            "5",
            "6",
            "7",
            "8"});
            this.cmbBuzzer.Location = new System.Drawing.Point(197, 31);
            this.cmbBuzzer.Name = "cmbBuzzer";
            this.cmbBuzzer.Size = new System.Drawing.Size(86, 20);
            this.cmbBuzzer.TabIndex = 32;
            // 
            // chkBoxIllegalExit
            // 
            this.chkBoxIllegalExit.AutoSize = true;
            this.chkBoxIllegalExit.Location = new System.Drawing.Point(88, 79);
            this.chkBoxIllegalExit.Margin = new System.Windows.Forms.Padding(2);
            this.chkBoxIllegalExit.Name = "chkBoxIllegalExit";
            this.chkBoxIllegalExit.Size = new System.Drawing.Size(96, 16);
            this.chkBoxIllegalExit.TabIndex = 33;
            this.chkBoxIllegalExit.Text = "Illegal Exit";
            this.chkBoxIllegalExit.UseVisualStyleBackColor = true;
            this.chkBoxIllegalExit.CheckedChanged += new System.EventHandler(this.chkBoxIllegalExit_CheckedChanged);
            // 
            // chkBoxIntrusion
            // 
            this.chkBoxIntrusion.AutoSize = true;
            this.chkBoxIntrusion.Location = new System.Drawing.Point(6, 79);
            this.chkBoxIntrusion.Margin = new System.Windows.Forms.Padding(2);
            this.chkBoxIntrusion.Name = "chkBoxIntrusion";
            this.chkBoxIntrusion.Size = new System.Drawing.Size(78, 16);
            this.chkBoxIntrusion.TabIndex = 34;
            this.chkBoxIntrusion.Text = "Intrusion";
            this.chkBoxIntrusion.UseVisualStyleBackColor = true;
            // 
            // chkBoxFrMode
            // 
            this.chkBoxFrMode.AutoSize = true;
            this.chkBoxFrMode.Location = new System.Drawing.Point(1037, 224);
            this.chkBoxFrMode.Margin = new System.Windows.Forms.Padding(2);
            this.chkBoxFrMode.Name = "chkBoxFrMode";
            this.chkBoxFrMode.Size = new System.Drawing.Size(66, 16);
            this.chkBoxFrMode.TabIndex = 35;
            this.chkBoxFrMode.Text = "FR Mode";
            this.chkBoxFrMode.UseVisualStyleBackColor = true;
            this.chkBoxFrMode.Visible = false;
            // 
            // chkBoxCardless
            // 
            this.chkBoxCardless.AutoSize = true;
            this.chkBoxCardless.Location = new System.Drawing.Point(1188, 224);
            this.chkBoxCardless.Margin = new System.Windows.Forms.Padding(2);
            this.chkBoxCardless.Name = "chkBoxCardless";
            this.chkBoxCardless.Size = new System.Drawing.Size(102, 16);
            this.chkBoxCardless.TabIndex = 36;
            this.chkBoxCardless.Text = "Cardless Mode";
            this.chkBoxCardless.UseVisualStyleBackColor = true;
            this.chkBoxCardless.Visible = false;
            // 
            // lblEntryMode
            // 
            this.lblEntryMode.AutoSize = true;
            this.lblEntryMode.Location = new System.Drawing.Point(157, 37);
            this.lblEntryMode.Name = "lblEntryMode";
            this.lblEntryMode.Size = new System.Drawing.Size(65, 12);
            this.lblEntryMode.TabIndex = 39;
            this.lblEntryMode.Text = "Entry Mode";
            this.lblEntryMode.Click += new System.EventHandler(this.lblEntryMode_Click);
            // 
            // cmbEntryMode
            // 
            this.cmbEntryMode.DropDownStyle = System.Windows.Forms.ComboBoxStyle.DropDownList;
            this.cmbEntryMode.FormattingEnabled = true;
            this.cmbEntryMode.Location = new System.Drawing.Point(228, 33);
            this.cmbEntryMode.Name = "cmbEntryMode";
            this.cmbEntryMode.Size = new System.Drawing.Size(89, 20);
            this.cmbEntryMode.TabIndex = 40;
            // 
            // lblFrMode
            // 
            this.lblFrMode.AutoSize = true;
            this.lblFrMode.Location = new System.Drawing.Point(175, 76);
            this.lblFrMode.Name = "lblFrMode";
            this.lblFrMode.Size = new System.Drawing.Size(47, 12);
            this.lblFrMode.TabIndex = 41;
            this.lblFrMode.Text = "FR Mode";
            // 
            // cmbFrMode
            // 
            this.cmbFrMode.DropDownStyle = System.Windows.Forms.ComboBoxStyle.DropDownList;
            this.cmbFrMode.FormattingEnabled = true;
            this.cmbFrMode.Location = new System.Drawing.Point(228, 72);
            this.cmbFrMode.Name = "cmbFrMode";
            this.cmbFrMode.Size = new System.Drawing.Size(89, 20);
            this.cmbFrMode.TabIndex = 42;
            // 
            // btnFRFailed
            // 
            this.btnFRFailed.Font = new System.Drawing.Font("黑体", 12F, System.Drawing.FontStyle.Bold, System.Drawing.GraphicsUnit.Point, ((byte)(134)));
            this.btnFRFailed.Location = new System.Drawing.Point(16, 26);
            this.btnFRFailed.Name = "btnFRFailed";
            this.btnFRFailed.Size = new System.Drawing.Size(140, 35);
            this.btnFRFailed.TabIndex = 37;
            this.btnFRFailed.Text = "FR Failed";
            this.btnFRFailed.UseVisualStyleBackColor = true;
            this.btnFRFailed.Click += new System.EventHandler(this.btnFRFailed_Click);
            // 
            // chkBoxStop
            // 
            this.chkBoxStop.AutoSize = true;
            this.chkBoxStop.Location = new System.Drawing.Point(188, 79);
            this.chkBoxStop.Margin = new System.Windows.Forms.Padding(2);
            this.chkBoxStop.Name = "chkBoxStop";
            this.chkBoxStop.Size = new System.Drawing.Size(108, 16);
            this.chkBoxStop.TabIndex = 38;
            this.chkBoxStop.Text = "Intrusion Stop";
            this.chkBoxStop.UseVisualStyleBackColor = true;
            // 
            // label6
            // 
            this.label6.AutoSize = true;
            this.label6.Font = new System.Drawing.Font("微软雅黑", 15F, System.Drawing.FontStyle.Regular, System.Drawing.GraphicsUnit.Point, ((byte)(134)));
            this.label6.Location = new System.Drawing.Point(11, 41);
            this.label6.Name = "label6";
            this.label6.Size = new System.Drawing.Size(86, 27);
            this.label6.TabIndex = 43;
            this.label6.Text = "A Enter:";
            // 
            // label7
            // 
            this.label7.AutoSize = true;
            this.label7.Font = new System.Drawing.Font("微软雅黑", 15F, System.Drawing.FontStyle.Regular, System.Drawing.GraphicsUnit.Point, ((byte)(134)));
            this.label7.Location = new System.Drawing.Point(178, 41);
            this.label7.Name = "label7";
            this.label7.Size = new System.Drawing.Size(91, 27);
            this.label7.TabIndex = 44;
            this.label7.Text = "A Leave:";
            // 
            // label8
            // 
            this.label8.AutoSize = true;
            this.label8.Font = new System.Drawing.Font("微软雅黑", 15F, System.Drawing.FontStyle.Regular, System.Drawing.GraphicsUnit.Point, ((byte)(134)));
            this.label8.Location = new System.Drawing.Point(11, 103);
            this.label8.Name = "label8";
            this.label8.Size = new System.Drawing.Size(85, 27);
            this.label8.TabIndex = 45;
            this.label8.Text = "B Enter:";
            // 
            // label9
            // 
            this.label9.AutoSize = true;
            this.label9.Font = new System.Drawing.Font("微软雅黑", 15F, System.Drawing.FontStyle.Regular, System.Drawing.GraphicsUnit.Point, ((byte)(134)));
            this.label9.Location = new System.Drawing.Point(178, 103);
            this.label9.Name = "label9";
            this.label9.Size = new System.Drawing.Size(90, 27);
            this.label9.TabIndex = 46;
            this.label9.Text = "B Leave:";
            // 
            // btnClearAlarm
            // 
            this.btnClearAlarm.Font = new System.Drawing.Font("黑体", 12F, System.Drawing.FontStyle.Bold, System.Drawing.GraphicsUnit.Point, ((byte)(134)));
            this.btnClearAlarm.Location = new System.Drawing.Point(6, 102);
            this.btnClearAlarm.Name = "btnClearAlarm";
            this.btnClearAlarm.Size = new System.Drawing.Size(286, 35);
            this.btnClearAlarm.TabIndex = 47;
            this.btnClearAlarm.Text = "Clear";
            this.btnClearAlarm.UseVisualStyleBackColor = true;
            this.btnClearAlarm.Click += new System.EventHandler(this.btnClearAlarm_Click);
            // 
            // btnSendFR
            // 
            this.btnSendFR.Font = new System.Drawing.Font("黑体", 12F, System.Drawing.FontStyle.Bold, System.Drawing.GraphicsUnit.Point, ((byte)(134)));
            this.btnSendFR.Location = new System.Drawing.Point(9, 24);
            this.btnSendFR.Name = "btnSendFR";
            this.btnSendFR.Size = new System.Drawing.Size(134, 35);
            this.btnSendFR.TabIndex = 48;
            this.btnSendFR.Text = "Send FR";
            this.btnSendFR.UseVisualStyleBackColor = true;
            this.btnSendFR.Click += new System.EventHandler(this.btnSendFR_Click);
            // 
            // cmbFrWg
            // 
            this.cmbFrWg.DropDownStyle = System.Windows.Forms.ComboBoxStyle.DropDownList;
            this.cmbFrWg.FormattingEnabled = true;
            this.cmbFrWg.Items.AddRange(new object[] {
            "NONE",
            "HLGA",
            "BIDIR",
            "ENTRY_CARDLESS",
            "ENTRY_FR",
            "ENTRY_POTD",
            "EXIT",
            "WAKE_UP",
            "STANDBY",
            "TIMESTAMP"});
            this.cmbFrWg.Location = new System.Drawing.Point(147, 31);
            this.cmbFrWg.Name = "cmbFrWg";
            this.cmbFrWg.Size = new System.Drawing.Size(89, 20);
            this.cmbFrWg.TabIndex = 49;
            // 
            // btnSetDirect
            // 
            this.btnSetDirect.Font = new System.Drawing.Font("黑体", 12F, System.Drawing.FontStyle.Bold, System.Drawing.GraphicsUnit.Point, ((byte)(134)));
            this.btnSetDirect.Location = new System.Drawing.Point(6, 20);
            this.btnSetDirect.Name = "btnSetDirect";
            this.btnSetDirect.Size = new System.Drawing.Size(134, 35);
            this.btnSetDirect.TabIndex = 50;
            this.btnSetDirect.Text = "Set Direct";
            this.btnSetDirect.UseVisualStyleBackColor = true;
            this.btnSetDirect.Click += new System.EventHandler(this.btnSetDirect_Click);
            // 
            // cmbDirect
            // 
            this.cmbDirect.DropDownStyle = System.Windows.Forms.ComboBoxStyle.DropDownList;
            this.cmbDirect.FormattingEnabled = true;
            this.cmbDirect.Items.AddRange(new object[] {
            "ENTER",
            "EXIT",
            "BOTH"});
            this.cmbDirect.Location = new System.Drawing.Point(146, 30);
            this.cmbDirect.Name = "cmbDirect";
            this.cmbDirect.Size = new System.Drawing.Size(89, 20);
            this.cmbDirect.TabIndex = 51;
            // 
            // groupBox1
            // 
            this.groupBox1.Controls.Add(this.cmbLEDStatus);
            this.groupBox1.Controls.Add(this.btnLED);
            this.groupBox1.Controls.Add(this.btnFRFailed);
            this.groupBox1.Controls.Add(this.btnTestLED);
            this.groupBox1.Controls.Add(this.cmbLEDGroup);
            this.groupBox1.Controls.Add(this.btnAllLED);
            this.groupBox1.Controls.Add(this.label4);
            this.groupBox1.Controls.Add(this.label3);
            this.groupBox1.Location = new System.Drawing.Point(350, 139);
            this.groupBox1.Name = "groupBox1";
            this.groupBox1.Size = new System.Drawing.Size(333, 146);
            this.groupBox1.TabIndex = 52;
            this.groupBox1.TabStop = false;
            this.groupBox1.Text = "LED";
            // 
            // groupBox2
            // 
            this.groupBox2.Controls.Add(this.cbOpenDir);
            this.groupBox2.Controls.Add(this.btnOpenB_0);
            this.groupBox2.Controls.Add(this.btnOpenA_0);
            this.groupBox2.Controls.Add(this.btnGetDoorStatus);
            this.groupBox2.Controls.Add(this.btnCloseA);
            this.groupBox2.Controls.Add(this.btnCloseB);
            this.groupBox2.Location = new System.Drawing.Point(350, 12);
            this.groupBox2.Name = "groupBox2";
            this.groupBox2.Size = new System.Drawing.Size(333, 112);
            this.groupBox2.TabIndex = 53;
            this.groupBox2.TabStop = false;
            this.groupBox2.Text = "Door";
            // 
            // cbOpenDir
            // 
            this.cbOpenDir.DropDownStyle = System.Windows.Forms.ComboBoxStyle.DropDownList;
            this.cbOpenDir.FormattingEnabled = true;
            this.cbOpenDir.ImeMode = System.Windows.Forms.ImeMode.NoControl;
            this.cbOpenDir.Items.AddRange(new object[] {
            "Open Left",
            "Open Right"});
            this.cbOpenDir.Location = new System.Drawing.Point(11, 31);
            this.cbOpenDir.Name = "cbOpenDir";
            this.cbOpenDir.Size = new System.Drawing.Size(98, 20);
            this.cbOpenDir.TabIndex = 16;
            // 
            // groupBox3
            // 
            this.groupBox3.Controls.Add(this.btnGetPassModel);
            this.groupBox3.Controls.Add(this.btnSetPassModel);
            this.groupBox3.Controls.Add(this.lblEntryMode);
            this.groupBox3.Controls.Add(this.cmbEntryMode);
            this.groupBox3.Controls.Add(this.lblFrMode);
            this.groupBox3.Controls.Add(this.cmbFrMode);
            this.groupBox3.Location = new System.Drawing.Point(694, 12);
            this.groupBox3.Name = "groupBox3";
            this.groupBox3.Size = new System.Drawing.Size(330, 112);
            this.groupBox3.TabIndex = 54;
            this.groupBox3.TabStop = false;
            this.groupBox3.Text = "Pass Model";
            // 
            // groupBox4
            // 
            this.groupBox4.Controls.Add(this.cmbFrId);
            this.groupBox4.Controls.Add(this.cmbFrWg);
            this.groupBox4.Controls.Add(this.btnSendFR);
            this.groupBox4.Location = new System.Drawing.Point(694, 139);
            this.groupBox4.Name = "groupBox4";
            this.groupBox4.Size = new System.Drawing.Size(330, 69);
            this.groupBox4.TabIndex = 55;
            this.groupBox4.TabStop = false;
            this.groupBox4.Text = "FR";
            // 
            // cmbFrId
            // 
            this.cmbFrId.DropDownStyle = System.Windows.Forms.ComboBoxStyle.DropDownList;
            this.cmbFrId.FormattingEnabled = true;
            this.cmbFrId.Items.AddRange(new object[] {
            "Door 1",
            "Door 2"});
            this.cmbFrId.Location = new System.Drawing.Point(242, 31);
            this.cmbFrId.Name = "cmbFrId";
            this.cmbFrId.Size = new System.Drawing.Size(75, 20);
            this.cmbFrId.TabIndex = 50;
            // 
            // groupBox5
            // 
            this.groupBox5.Controls.Add(this.btnPlayBuzzer);
            this.groupBox5.Controls.Add(this.label5);
            this.groupBox5.Controls.Add(this.cmbBuzzer);
            this.groupBox5.Location = new System.Drawing.Point(694, 214);
            this.groupBox5.Name = "groupBox5";
            this.groupBox5.Size = new System.Drawing.Size(330, 71);
            this.groupBox5.TabIndex = 56;
            this.groupBox5.TabStop = false;
            this.groupBox5.Text = "Buzzer";
            // 
            // groupBox6
            // 
            this.groupBox6.Controls.Add(this.chkBoxStop);
            this.groupBox6.Controls.Add(this.chkBoxIllegalExit);
            this.groupBox6.Controls.Add(this.chkBoxIntrusion);
            this.groupBox6.Controls.Add(this.btnResetEvent);
            this.groupBox6.Location = new System.Drawing.Point(1038, 12);
            this.groupBox6.Name = "groupBox6";
            this.groupBox6.Size = new System.Drawing.Size(300, 112);
            this.groupBox6.TabIndex = 57;
            this.groupBox6.TabStop = false;
            this.groupBox6.Text = "Event";
            // 
            // groupBox7
            // 
            this.groupBox7.Controls.Add(this.btnSetDirect);
            this.groupBox7.Controls.Add(this.cmbDirect);
            this.groupBox7.Location = new System.Drawing.Point(1038, 139);
            this.groupBox7.Name = "groupBox7";
            this.groupBox7.Size = new System.Drawing.Size(300, 69);
            this.groupBox7.TabIndex = 58;
            this.groupBox7.TabStop = false;
            this.groupBox7.Text = "Pass Direct";
            // 
            // groupBox8
            // 
            this.groupBox8.Controls.Add(this.btnEventBreakIn);
            this.groupBox8.Controls.Add(this.btnEventMantrap);
            this.groupBox8.Controls.Add(this.btnEventVerificationZone);
            this.groupBox8.Controls.Add(this.btnEventSafetyZoneOccupied);
            this.groupBox8.Controls.Add(this.btnClearAlarm);
            this.groupBox8.Location = new System.Drawing.Point(16, 140);
            this.groupBox8.Name = "groupBox8";
            this.groupBox8.Size = new System.Drawing.Size(300, 145);
            this.groupBox8.TabIndex = 59;
            this.groupBox8.TabStop = false;
            this.groupBox8.Text = "Alarm";
            // 
            // FormMain
            // 
            this.AutoScaleDimensions = new System.Drawing.SizeF(6F, 12F);
            this.AutoScaleMode = System.Windows.Forms.AutoScaleMode.Font;
            this.ClientSize = new System.Drawing.Size(1351, 723);
            this.Controls.Add(this.groupBox8);
            this.Controls.Add(this.groupBox7);
            this.Controls.Add(this.groupBox6);
            this.Controls.Add(this.groupBox5);
            this.Controls.Add(this.groupBox4);
            this.Controls.Add(this.groupBox3);
            this.Controls.Add(this.groupBox2);
            this.Controls.Add(this.groupBox1);
            this.Controls.Add(this.label9);
            this.Controls.Add(this.label8);
            this.Controls.Add(this.label7);
            this.Controls.Add(this.label6);
            this.Controls.Add(this.chkBoxCardless);
            this.Controls.Add(this.chkBoxFrMode);
            this.Controls.Add(this.tbLog);
            this.Controls.Add(this.labelBExit);
            this.Controls.Add(this.labelBEnter);
            this.Controls.Add(this.labelAExit);
            this.Controls.Add(this.labelAEnter);
            this.Controls.Add(this.btnOpenB);
            this.Controls.Add(this.btnOpenA);
            this.Name = "FormMain";
            this.StartPosition = System.Windows.Forms.FormStartPosition.CenterScreen;
            this.Text = "IPC Demo";
            this.Load += new System.EventHandler(this.Form1_Load);
            this.groupBox1.ResumeLayout(false);
            this.groupBox1.PerformLayout();
            this.groupBox2.ResumeLayout(false);
            this.groupBox3.ResumeLayout(false);
            this.groupBox3.PerformLayout();
            this.groupBox4.ResumeLayout(false);
            this.groupBox5.ResumeLayout(false);
            this.groupBox5.PerformLayout();
            this.groupBox6.ResumeLayout(false);
            this.groupBox6.PerformLayout();
            this.groupBox7.ResumeLayout(false);
            this.groupBox8.ResumeLayout(false);
            this.ResumeLayout(false);
            this.PerformLayout();

        }

        #endregion

        private System.Windows.Forms.Button btnOpenA;
        private System.Windows.Forms.Button btnCloseA;
        private System.Windows.Forms.Button btnOpenB;
        private System.Windows.Forms.Button btnCloseB;
        private System.Windows.Forms.Label labelAEnter;
        private System.Windows.Forms.Label labelAExit;
        private System.Windows.Forms.Label labelBEnter;
        private System.Windows.Forms.Label labelBExit;
        private System.Windows.Forms.TextBox tbLog;
        private System.Windows.Forms.Button btnOpenB_0;
        private System.Windows.Forms.Button btnOpenA_0;
        private System.Windows.Forms.Button btnGetDoorStatus;
        private System.Windows.Forms.Button btnLED;
        private System.Windows.Forms.Button btnSetPassModel;
        private System.Windows.Forms.Button btnGetPassModel;
        private System.Windows.Forms.Button btnEventMantrap;
        private System.Windows.Forms.Button btnEventBreakIn;
        private System.Windows.Forms.ComboBox cmbLEDGroup;
        private System.Windows.Forms.Label label3;
        private System.Windows.Forms.Label label4;
        private System.Windows.Forms.ComboBox cmbLEDStatus;
        private System.Windows.Forms.Button btnAllLED;
        private System.Windows.Forms.Button btnTestLED;
        private System.Windows.Forms.Button btnEventVerificationZone;
        private System.Windows.Forms.Button btnEventSafetyZoneOccupied;
        private System.Windows.Forms.Button btnResetEvent;
        private System.Windows.Forms.Button btnPlayBuzzer;
        private System.Windows.Forms.Label label5;
        private System.Windows.Forms.ComboBox cmbBuzzer;
        private System.Windows.Forms.CheckBox chkBoxIllegalExit;
        private System.Windows.Forms.CheckBox chkBoxIntrusion;
        private System.Windows.Forms.CheckBox chkBoxFrMode;
        private System.Windows.Forms.CheckBox chkBoxCardless;
        private System.Windows.Forms.Button btnFRFailed;
        private System.Windows.Forms.CheckBox chkBoxStop;
        private System.Windows.Forms.Label lblEntryMode;
        private System.Windows.Forms.ComboBox cmbEntryMode;
        private System.Windows.Forms.Label lblFrMode;
        private System.Windows.Forms.ComboBox cmbFrMode;
        private System.Windows.Forms.Label label6;
        private System.Windows.Forms.Label label7;
        private System.Windows.Forms.Label label8;
        private System.Windows.Forms.Label label9;
        private System.Windows.Forms.Button btnClearAlarm;
        private System.Windows.Forms.Button btnSendFR;
        private System.Windows.Forms.ComboBox cmbFrWg;
        private System.Windows.Forms.Button btnSetDirect;
        private System.Windows.Forms.ComboBox cmbDirect;
        private System.Windows.Forms.GroupBox groupBox1;
        private System.Windows.Forms.GroupBox groupBox2;
        private System.Windows.Forms.ComboBox cbOpenDir;
        private System.Windows.Forms.GroupBox groupBox3;
        private System.Windows.Forms.GroupBox groupBox4;
        private System.Windows.Forms.ComboBox cmbFrId;
        private System.Windows.Forms.GroupBox groupBox5;
        private System.Windows.Forms.GroupBox groupBox6;
        private System.Windows.Forms.GroupBox groupBox7;
        private System.Windows.Forms.GroupBox groupBox8;
    }
}

