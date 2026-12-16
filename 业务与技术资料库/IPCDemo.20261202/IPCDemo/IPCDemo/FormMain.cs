using IPCDemo.model;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;
using System;
using System.Collections.Generic;
using System.Configuration;
using System.Drawing;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;

namespace IPCDemo
{
    public partial class FormMain : Form
    {
        TcpClientHelper tcpClientHelper;

        private class LedStatus
        {
            public string LedColor { get; set; }
            public int LedColorID { get; set; }
        }

        //bool logic = false;
        //bool allowEnter = true;
        //bool safetyZoneClear = true;
        //bool InnerZoneClear = true;
        //bool eventEnter = false;

        // SET_PASS_MODEL — edit these four when site requirements change.
        // 通行模式编码: 1=授权进入, 2=自由进入(cardless), 3=禁止进入
        // door_1: 2 = cardless preset, 1 = normal preset
        // door_2: 3 = cardless preset, 3 = normal preset (edit only these two when needed, e.g. 3:3 -> your pair)
        private const int PassCardlessDoor1 = 2;
        private const int PassCardlessDoor2 = 2;
        private const int PassNormalDoor1 = 1;
        private const int PassNormalDoor2 = 1;

        //EVENT_SAFETY_ZONE_OCCUPIED
        //EVENT_SAFETY_ZONE_CLEARED
        public FormMain()
        {
            InitializeComponent();
            tcpClientHelper = new TcpClientHelper();
            tcpClientHelper.MessageReceived += TcpClientHelper_MessageReceived;

            // Pass mode selectors (new protocol: enter_mode + fr_mode)
            cmbEntryMode.DisplayMember = "Value";
            cmbEntryMode.ValueMember = "Key";
            cmbEntryMode.DataSource = new BindingSource(new Dictionary<int, string>
            {
                { 1, "1 - Normal" },
                { 2, "2 - Cardless" },
            }, null);

            cmbFrMode.DisplayMember = "Value";
            cmbFrMode.ValueMember = "Key";
            cmbFrMode.DataSource = new BindingSource(new Dictionary<int, string>
            {
                { 1, "1 - No FR" },
                { 2, "2 - 1:1" },
                { 3, "3 - POTD" },
            }, null);
        }

        private void TcpClientHelper_MessageReceived(string obj)
        {
            ParseDataAsync(obj);
            RunLog(obj);
        }

        private void RunLog(string message, string command = "")
        {
            if (tbLog.InvokeRequired)
            {
                tbLog.Invoke(new Action<string, string>(RunLog), message);
                return;
            }

            const int COMMAND_WIDTH = 15;
            string displayCmd = command.Length > COMMAND_WIDTH - 2
                ? command.Substring(0, COMMAND_WIDTH - 2) + ".."
                : command;
            string paddedCmd = displayCmd.PadRight(COMMAND_WIDTH);

            tbLog.AppendText($"[{DateTime.Now:HH:mm:ss}] [{paddedCmd}] {message}{Environment.NewLine}");
            tbLog.ScrollToCaret(); // 自动滚动到底部
        }

        private async Task ParseDataAsync(string jsonStr)
        {
            try
            {
                var jsons = MultJsonParse.ParseMultipleJsonObjects(jsonStr);

                foreach (var item in jsons)
                {
                    if ((string)item["cmd"] == "EVENT_COUNT_SYNC")
                    {
                        var data = ((JObject)item["data"]).ToObject<CountSyncData>();
                        // 更新界面通行人数显示
                        if (data.DoorId == 1)
                        {
                            labelAEnter.Invoke(new Action<string>(msg => labelAEnter.Text = msg), data.EnterTotal.ToString());
                            labelAExit.Invoke(new Action<string>(msg => labelAExit.Text = msg), data.LeaveTotal.ToString());
                        }
                        if (data.DoorId == 2)
                        {
                            labelBEnter.Invoke(new Action<string>(msg => labelBEnter.Text = msg), data.EnterTotal.ToString());
                            labelBExit.Invoke(new Action<string>(msg => labelBExit.Text = msg), data.LeaveTotal.ToString());
                        }
                    }
                    else if ((string)item["cmd"] == "EVENT_ENTER")
                    {
                        //var data = ((JObject)item["data"]).ToObject<EventData>();
                        //if (data.DoorId == 2)
                        //{
                        //    OpenDoor(1, 1, 2);
                        //    SetAllLEDStatusCustom1();
                        //}
                    }
                    else if ((string)item["cmd"] == "QUERY_DOOR_STATUS")
                    {
                        //MessageBox.Show("aa");
                    }
                    else if ((string)item["cmd"] == "QUERY_PASS_MODEL")
                    {
                        // New protocol: data = { enter_mode, fr_mode }
                        var dataToken = item["data"] as JObject;
                        if (dataToken != null)
                        {
                            var mode = dataToken.ToObject<PassMode>();
                            if (mode != null)
                            {
                                cmbEntryMode.Invoke(new Action(() => cmbEntryMode.SelectedValue = mode.EnterMode));
                                cmbFrMode.Invoke(new Action(() => cmbFrMode.SelectedValue = mode.FrMode));
                            }
                        }
                    }
                    else if ((string)item["cmd"] == "EVENT_SAFETY_ZONE_OCCUPIED")
                    {
                        var data = ((JObject)item["data"]).ToObject<EventData>();
                        btnEventSafetyZoneOccupied.Invoke(new Action<Color>(color => btnEventSafetyZoneOccupied.BackColor = color), Color.Red);
                        //if(logic == true)
                        //{
                        //    safetyZoneClear = false;
                        //    allowEnter = false;
                        //}
                        //if(data.EventId == 8102 && data.DoorId == 1)
                        //{
                        //    if (chkBoxIllegalExit.Checked)
                        //    {
                        //        PlayBuzzer(1);
                        //        await Task.Delay(3000);
                        //    }

                        //}
                    }
                    else if ((string)item["cmd"] == "EVENT_SAFETY_ZONE_CLEARED")
                    {
                        var data = ((JObject)item["data"]).ToObject<EventData>();
                        btnEventSafetyZoneOccupied.Invoke(new Action<Color>(color => btnEventSafetyZoneOccupied.BackColor = color), Color.LightGreen);
                    }
                    else if ((string)item["cmd"] == "EVENT_SAFETY_ZONE_CLEARED")
                    {
                        var data = ((JObject)item["data"]).ToObject<EventData>();
                        btnEventMantrap.Invoke(new Action<Color>(color => btnEventMantrap.BackColor = color), Color.LightGreen);
                        btnEventBreakIn.Invoke(new Action<Color>(color => btnEventBreakIn.BackColor = color), Color.LightGreen);
                    }
                    else if ((string)item["cmd"] == "EVENT_MANTRAP")
                    {
                        btnEventMantrap.Invoke(new Action<Color>(color => btnEventMantrap.BackColor = color), Color.Red);
                        //SetAllLEDStatusCustom6();
                        //PlayBuzzer(1);
                        //await Task.Delay(3000);
                    }
                    else if ((string)item["cmd"] == "EVENT_INTRUSION")
                    {
                        if (chkBoxIntrusion.Checked)
                        {
                            btnEventBreakIn.Invoke(new Action<Color>(color => btnEventBreakIn.BackColor = color), Color.Red);
                            //SetAllLEDStatusCustom6();
                            //PlayBuzzer(1);
                            //await Task.Delay(1500);
                        }
                    }
                    //else if ((string)item["cmd"] == "EVENT_BREAK_IN")
                    //{
                    //    btnEventBreakIn.Invoke(new Action<Color>(color => btnEventBreakIn.BackColor = color), Color.Red);
                    //}
                }

                //var json = JsonConvert.DeserializeObject<model.BaseCommand<dynamic>>(jsonStr);

                //if (json.Cmd == "EVENT_COUNT_SYNC")
                //{
                //    var data = ((JObject)json.Data).ToObject<CountSyncData>();

                //    // 更新界面通行人数显示
                //    if (data.DoorId == 1)
                //    {
                //        labelAEnter.Invoke(new Action<string>(msg => labelAEnter.Text = msg), data.EnterTotal.ToString());
                //        labelAExit.Invoke(new Action<string>(msg => labelAExit.Text = msg), data.LeaveTotal.ToString());
                //    }
                //    if (data.DoorId == 2)
                //    {
                //        labelBEnter.Invoke(new Action<string>(msg => labelBEnter.Text = msg), data.EnterTotal.ToString());
                //        labelBExit.Invoke(new Action<string>(msg => labelBExit.Text = msg), data.LeaveTotal.ToString());
                //        //labelBEnter.Text = data.EnterTotal.ToString();
                //        //labelBExit.Text = data.LeaveTotal.ToString();
                //    }
                //}
            }
            catch (Exception ex)
            {
                RunLog(ex.Message);
                // throw;
            }
        }

        private async void SendTcpData(string message)
        {
            if (!tcpClientHelper.IsConnected)
            {
                RunLog("UnConnect to GateService, ReConnect to Gate");
                ConnectToGate();
                // return;
            }

            RunLog(message);
            await tcpClientHelper.SendAsync(message);
        }

        private async void ConnectToGate()
        {
            string serverIp = ConfigurationManager.AppSettings["ServerIP"];
            string serverPort = ConfigurationManager.AppSettings["ServerPort"];

            bool success = await tcpClientHelper.ConnectAsync(serverIp, int.Parse(serverPort));

            if (success)
            {
                RunLog($"Connect to Server Success, IP:{serverIp} Port:{serverPort}", "CONNECT");
                sentClientRegist();
            }
            else
            {
                RunLog($"Connect Server Failed, IP:{serverIp}, Port:{serverPort}", "CONNECT");
            }
        }

        private async void Form1_Load(object sender, EventArgs e)
        {
            ConnectToGate();
        }

        private void btnOpenA_Click(object sender, EventArgs e)
        {
            SetAllLEDStatusCustom3();
            OpenDoor(1, 1, 1);
        }

        private void btnCloseA_Click(object sender, EventArgs e)
        {
            OpenDoor(1, 0, 1);
            ResetAllLEDStatus();
        }

        private void btnOpenB_Click(object sender, EventArgs e)
        {
            SetAllLEDStatusCustom4();
            OpenDoor(2, 1, 1);
        }

        private void btnCloseB_Click(object sender, EventArgs e)
        {
            OpenDoor(2, 0, 1);
            ResetAllLEDStatus();
        }

        private void btnOpenA_0_Click(object sender, EventArgs e)
        {
            int direction = cbOpenDir.SelectedIndex + 1;
            OpenDoor(1, 1, direction);
            SetAllLEDStatusCustom1();
        }

        private void btnCloseA_0_Click(object sender, EventArgs e)
        {
            OpenDoor(1, 0, 2);
        }

        private void btnOpenB_0_Click(object sender, EventArgs e)
        {
            int direction = cbOpenDir.SelectedIndex + 1;
            OpenDoor(2, 1, direction);
            SetAllLEDStatusCustom2();
        }

        private void btnCloseB_0_Click(object sender, EventArgs e)
        {
            OpenDoor(2, 0, 2);
        }

        private void btnGetDoorStatus_Click(object sender, EventArgs e)
        {
            GetDoorStatus();
        }

        private void btnLED_Click(object sender, EventArgs e)
        {
            SetLEDStatus();
        }

        private void btnAllLED_Click(object sender, EventArgs e)
        {
            SetAllLEDStatus();
        }

        private void btnTestLED_Click(object sender, EventArgs e)
        {
            SetLEDStatusTest();
        }

        private void btnGetPassModel_Click(object sender, EventArgs e)
        {
            // QUERY_PASS_MODEL: no data payload. Receiver returns current door pass modes in `data`.
            var command = new
            {
                cmd = "QUERY_PASS_MODEL",
                billno = DateTime.Now.ToString("yyyyMMddHHmmssfff"),
                target = 33,  // MQ  = 33
                source = 1,   // IPC = 1
                msg = "Query Pass Model"
            };

            SendTcpData(JsonConvert.SerializeObject(command));
        }

        private void btnSetPassModel_Click(object sender, EventArgs e)
        {
            if (cmbEntryMode.SelectedValue == null || cmbFrMode.SelectedValue == null)
            {
                RunLog("[Error] Please select Entry Mode and FR Mode.");
                return;
            }

            int entryMode = Convert.ToInt32(cmbEntryMode.SelectedValue);
            int frMode = Convert.ToInt32(cmbFrMode.SelectedValue);

            var command = new model.BaseCommand<model.PassMode>
            {
                Cmd = "SET_PASS_MODEL",
                BillNo = DateTime.Now.ToString("yyyyMMddHHmmssfff"),
                Target = 33,
                Source = 1,
                Msg = "Set Pass Model",
                Data = new model.PassMode
                {
                    EnterMode = entryMode,
                    FrMode = frMode
                }
            };

            SendTcpData(JsonConvert.SerializeObject(command));
        }

        private void OpenDoor(int door, int status, int direct)
        {
            var command = new model.BaseCommand<List<model.DoorCommand>>()
            {
                Cmd = "OPEN_DOOR",
                BillNo = DateTime.Now.ToString("yyyyMMddHHmmssfff"),
                Target = 33,
                Source = 1,
                Msg = status == 1 ? "OPEN" : "CLOSE",
            };
            command.Data = new List<model.DoorCommand>();
            command.Data.Add(new model.DoorCommand()
            {
                Door = door,
                Status = status,
                Direct = direct
            });

            SendTcpData(JsonConvert.SerializeObject(command));
        }

        private void GetDoorStatus()
        {
            var command = new model.BaseCommand<List<model.DoorCommand>>()
            {
                Cmd = "QUERY_DOOR_STATUS",
                BillNo = DateTime.Now.ToString("yyyyMMddHHmmssfff"),
                Target = 33,
                Source = 1,
                Msg = "Query Door Status",
            };

            SendTcpData(JsonConvert.SerializeObject(command));
        }

        private void SetLEDStatus()
        {
            int LedGroup = cmbLEDGroup.SelectedIndex + 1;
            int LedStatus = Convert.ToInt32(cmbLEDStatus.SelectedValue.ToString());
            var command = new model.BaseCommand<List<model.LedCommand>>()
            {
                Cmd = "SET_LED_STATUS",
                BillNo = DateTime.Now.ToString("yyyyMMddHHmmssfff"),
                Target = 33,
                Source = 1,
                Msg = "Set LED Status",
            };
            command.Data = new List<model.LedCommand>();
            command.Data.Add(new model.LedCommand()
            {
                Led = LedGroup,
                Status = LedStatus,
            });

            SendTcpData(JsonConvert.SerializeObject(command));
        }

        private void SetLEDStatusTest()
        {
            var command = new model.BaseCommand<List<model.LedCommand>>()
            {
                Cmd = "SET_LED_STATUS",
                BillNo = DateTime.Now.ToString("yyyyMMddHHmmssfff"),
                Target = 33,
                Source = 1,
                Msg = "Set LED Status",
            };
            command.Data = new List<model.LedCommand>();
            command.Data.Add(new model.LedCommand()
            {
                Led = 4,
                Status = 2,
            });

            var command1 = new model.BaseCommand<List<model.LedCommand>>()
            {
                Cmd = "SET_LED_STATUS",
                BillNo = DateTime.Now.ToString("yyyyMMddHHmmssfff"),
                Target = 33,
                Source = 1,
                Msg = "Set LED Status",
            };
            command1.Data = new List<model.LedCommand>();
            command1.Data.Add(new model.LedCommand()
            {
                Led = 4,
                Status = 4,
            });

            var command2 = new model.BaseCommand<List<model.LedCommand>>()
            {
                Cmd = "SET_LED_STATUS",
                BillNo = DateTime.Now.ToString("yyyyMMddHHmmssfff"),
                Target = 33,
                Source = 1,
                Msg = "Set LED Status",
            };
            command2.Data = new List<model.LedCommand>();
            command2.Data.Add(new model.LedCommand()
            {
                Led = 4,
                Status = 1,
            });

            var command3 = new model.BaseCommand<List<model.LedCommand>>()
            {
                Cmd = "SET_LED_STATUS",
                BillNo = DateTime.Now.ToString("yyyyMMddHHmmssfff"),
                Target = 33,
                Source = 1,
                Msg = "Set LED Status",
            };
            command3.Data = new List<model.LedCommand>();
            command3.Data.Add(new model.LedCommand()
            {
                Led = 4,
                Status = 8,
            });

            //loop 2 times
            for (int i = 1; i <= 2; i++)
            {
                SendTcpData(JsonConvert.SerializeObject(command));
                Thread.Sleep(1000);
                SendTcpData(JsonConvert.SerializeObject(command1));
                Thread.Sleep(1000);
                SendTcpData(JsonConvert.SerializeObject(command2));
                Thread.Sleep(1000);
                SendTcpData(JsonConvert.SerializeObject(command3));
                Thread.Sleep(1000);
            }

        }

        private void SetAllLEDStatusCustom1()
        {
            var command = new model.BaseCommand<List<model.LedCommand>>()
            {
                Cmd = "SET_LED_STATUS",
                BillNo = DateTime.Now.ToString("yyyyMMddHHmmssfff"),
                Target = 33,
                Source = 1,
                Msg = "Set LED Status",
            };
            command.Data = new List<model.LedCommand>();
            command.Data.Add(new model.LedCommand()
            {
                Led = 1,
                Status = 1,
            });
            command.Data.Add(new model.LedCommand()
            {
                Led = 5,
                Status = 1,
            });
            command.Data.Add(new model.LedCommand()
            {
                Led = 4,
                Status = 1,
            });
            if (chkBoxFrMode.Checked)
            {
                command.Data.Add(new model.LedCommand()
                {
                    Led = 4,
                    Status = 1,
                });
            }
            command.Data.Add(new model.LedCommand()
            {
                Led = 7,
                Status = 2,
            });

            SendTcpData(JsonConvert.SerializeObject(command));
        }

        private void SetAllLEDStatusCustom2()
        {
            var command = new model.BaseCommand<List<model.LedCommand>>()
            {
                Cmd = "SET_LED_STATUS",
                BillNo = DateTime.Now.ToString("yyyyMMddHHmmssfff"),
                Target = 33,
                Source = 1,
                Msg = "Set LED Status",
            };
            command.Data = new List<model.LedCommand>();
            command.Data.Add(new model.LedCommand()
            {
                Led = 1,
                Status = 1,
            });
            command.Data.Add(new model.LedCommand()
            {
                Led = 2,
                Status = 1,
            });
            if (chkBoxCardless.Checked && chkBoxFrMode.Checked == false)
            {
                command.Data.Add(new model.LedCommand()
                {
                    Led = 4,
                    Status = 1,
                });
            }
            command.Data.Add(new model.LedCommand()
            {
                Led = 7,
                Status = 2,
            });

            SendTcpData(JsonConvert.SerializeObject(command));
        }

        private void SetAllLEDStatusCustom3()
        {
            var command = new model.BaseCommand<List<model.LedCommand>>()
            {
                Cmd = "SET_LED_STATUS",
                BillNo = DateTime.Now.ToString("yyyyMMddHHmmssfff"),
                Target = 33,
                Source = 1,
                Msg = "Set LED Status",
            };
            command.Data = new List<model.LedCommand>();
            command.Data.Add(new model.LedCommand()
            {
                Led = 1,
                Status = 2,
            });
            command.Data.Add(new model.LedCommand()
            {
                Led = 6,
                Status = 1,
            });
            command.Data.Add(new model.LedCommand()
            {
                Led = 4,
                Status = 1,
            });
            command.Data.Add(new model.LedCommand()
            {
                Led = 7,
                Status = 1,
            });

            SendTcpData(JsonConvert.SerializeObject(command));
        }


        private void SetAllLEDStatusCustom4()
        {
            var command = new model.BaseCommand<List<model.LedCommand>>()
            {
                Cmd = "SET_LED_STATUS",
                BillNo = DateTime.Now.ToString("yyyyMMddHHmmssfff"),
                Target = 33,
                Source = 1,
                Msg = "Set LED Status",
            };
            command.Data = new List<model.LedCommand>();
            command.Data.Add(new model.LedCommand()
            {
                Led = 1,
                Status = 2,
            });
            command.Data.Add(new model.LedCommand()
            {
                Led = 3,
                Status = 1,
            });
            //command.Data.Add(new model.LedCommand()
            //{
            //    Led = 4,
            //    Status = 1,
            //});
            command.Data.Add(new model.LedCommand()
            {
                Led = 7,
                Status = 1,
            });

            SendTcpData(JsonConvert.SerializeObject(command));
        }

        private void SetAllLEDStatusCustom5()
        {
            var command = new model.BaseCommand<List<model.LedCommand>>()
            {
                Cmd = "SET_LED_STATUS",
                BillNo = DateTime.Now.ToString("yyyyMMddHHmmssfff"),
                Target = 33,
                Source = 1,
                Msg = "Set LED Status",
            };
            command.Data = new List<model.LedCommand>();
            command.Data.Add(new model.LedCommand()
            {
                Led = 1,
                Status = 1,
            });
            command.Data.Add(new model.LedCommand()
            {
                Led = 3,
                Status = 1,
            });
            command.Data.Add(new model.LedCommand()
            {
                Led = 4,
                Status = 4,
            });


            command.Data.Add(new model.LedCommand()
            {
                Led = 7,
                Status = 2,
            });

            SendTcpData(JsonConvert.SerializeObject(command));
        }

        private void SetAllLEDStatusCustom6()
        {
            var command = new model.BaseCommand<List<model.LedCommand>>()
            {
                Cmd = "SET_LED_STATUS",
                BillNo = DateTime.Now.ToString("yyyyMMddHHmmssfff"),
                Target = 33,
                Source = 1,
                Msg = "Set LED Status",
            };
            command.Data = new List<model.LedCommand>();
            command.Data.Add(new model.LedCommand()
            {
                Led = 1,
                Status = 1,
            });
            //command.Data.Add(new model.LedCommand()
            //{
            //    Led = 3,
            //    Status = 1,
            //});
            command.Data.Add(new model.LedCommand()
            {
                Led = 4,
                Status = 15,
            });
            command.Data.Add(new model.LedCommand()
            {
                Led = 7,
                Status = 2,
            });

            SendTcpData(JsonConvert.SerializeObject(command));
        }

        private void ResetAllLEDStatus()
        {
            var command = new model.BaseCommand<List<model.LedCommand>>()
            {
                Cmd = "SET_LED_STATUS",
                BillNo = DateTime.Now.ToString("yyyyMMddHHmmssfff"),
                Target = 33,
                Source = 1,
                Msg = "Set LED Status",
            };
            command.Data = new List<model.LedCommand>();
            command.Data.Add(new model.LedCommand()
            {
                Led = 1,
                Status = 1,
            });
            command.Data.Add(new model.LedCommand()
            {
                Led = 4,
                Status = 0,
            });
            command.Data.Add(new model.LedCommand()
            {
                Led = 7,
                Status = 2,
            });

            SendTcpData(JsonConvert.SerializeObject(command));
        }

        private void SetAllLEDStatus()
        {
            var command = new model.BaseCommand<List<model.LedCommand>>()
            {
                Cmd = "SET_LED_STATUS",
                BillNo = DateTime.Now.ToString("yyyyMMddHHmmssfff"),
                Target = 33,
                Source = 1,
                Msg = "Set LED Status",
            };
            command.Data = new List<model.LedCommand>();
            command.Data.Add(new model.LedCommand()
            {
                Led = 1,
                Status = 1,
            });
            command.Data.Add(new model.LedCommand()
            {
                Led = 2,
                Status = 1,
            });
            command.Data.Add(new model.LedCommand()
            {
                Led = 3,
                Status = 2,
            });
            command.Data.Add(new model.LedCommand()
            {
                Led = 4,
                Status = 15,
            });
            command.Data.Add(new model.LedCommand()
            {
                Led = 5,
                Status = 2,
            });
            command.Data.Add(new model.LedCommand()
            {
                Led = 6,
                Status = 2,
            });
            command.Data.Add(new model.LedCommand()
            {
                Led = 7,
                Status = 2,
            });
            command.Data.Add(new model.LedCommand()
            {
                Led = 8,
                Status = 15,
            });

            SendTcpData(JsonConvert.SerializeObject(command));
        }

        private void ComboBoxLedStatusGroup(object sender, EventArgs e)
        {
            int LedGroup = cmbLEDGroup.SelectedIndex + 1;

            Dictionary<int, string> comboSource = new Dictionary<int, string>();
            if (LedGroup != 4 && LedGroup != 8)
            {
                comboSource.Add(0, "Off");
                comboSource.Add(1, "Green");
                comboSource.Add(2, "Red");
                comboSource.Add(3, "Green + Red");
            }
            else
            {
                comboSource.Add(0, "Off");
                comboSource.Add(1, "Green");
                comboSource.Add(2, "Red");
                comboSource.Add(4, "Yellow");
                comboSource.Add(5, "Green + Yellow");
                comboSource.Add(8, "Blue");
                comboSource.Add(15, "All");
            }

            cmbLEDStatus.DataSource = new BindingSource(comboSource, null);
            cmbLEDStatus.DisplayMember = "Value"; // The Name
            cmbLEDStatus.ValueMember = "Key";     // The ID

        }

        private void PlayBuzzer(int x)
        {
            var command = new
            {
                cmd = "PLAY_BUZZER",
                billno = DateTime.Now.ToString("yyyyMMddHHmmssfff"),
                target = 33,
                source = 1,
                msg = "Play Buzzer",
                data = new
                {
                    voice = x
                }
            };

            SendTcpData(JsonConvert.SerializeObject(command));

        }

        private void btnResetEvent_Click(object sender, EventArgs e)
        {
            btnEventBreakIn.BackColor = Color.White;
            btnEventMantrap.BackColor = Color.White;
            btnEventSafetyZoneOccupied.BackColor = Color.White;
            btnEventVerificationZone.BackColor = Color.White;
            ResetAllLEDStatus();
        }

        private void btnPlayBuzzer_Click(object sender, EventArgs e)
        {
            int buzzer = cmbBuzzer.SelectedIndex;
            PlayBuzzer(buzzer);
            //PlayBuzzer(13);
        }

        private void btnFRFailed_Click(object sender, EventArgs e)
        {
            SetAllLEDStatusCustom5();
            OpenDoor(2, 1, 1);
        }

        private async void btnEventBreakIn_Click(object sender, EventArgs e)
        {
            btnEventBreakIn.Invoke(new Action<Color>(color => btnEventBreakIn.BackColor = color), Color.Red);
            SetAllLEDStatusCustom6();

            btnEventBreakIn.Enabled = false;

            do
            {
                PlayBuzzer(1);

                // 2. Use 'await Task.Delay' instead of 'Thread.Sleep'
                // This keeps the UI responsive!
                await Task.Delay(1000);

            } while (chkBoxStop.Checked); // Loops while checked, stops when unchecked

            btnEventBreakIn.Enabled = true;


        }

        private void chkBoxCardless_CheckedChanged(object sender, EventArgs e)
        {
            // Legacy checkbox mode switching is deprecated (new protocol uses dropdowns + Set button).
        }

        private void chkBoxIllegalExit_CheckedChanged(object sender, EventArgs e)
        {

        }

        private void lblEntryMode_Click(object sender, EventArgs e)
        {

        }

        private void btnClearAlarm_Click(object sender, EventArgs e)
        {
            var command = new
            {
                cmd = "CLEAR_ALARM",
                billno = DateTime.Now.ToString("yyyyMMddHHmmssfff"),
                target = 33,
                source = 1,
                msg = "Clear Alarm"
                //data = new
                //{
                //    data = ""
                //}
            };

            SendTcpData(JsonConvert.SerializeObject(command));
        }

        private void btnSendFR_Click(object sender, EventArgs e)
        {
            var modes = new Dictionary<String, int>()
            {
                { "NONE", 1044480 },
                { "HLGA", 1044481 },
                { "BIDIR", 1044482 },
                { "ENTRY_CARDLESS", 1044483 },
                { "ENTRY_FR", 1044484 },
                { "ENTRY_POTD", 1044485 },
                { "EXIT", 1044486 },
                { "WAKE_UP", 1040384 },
                { "STANDBY", 1040385 },
                { "TIMESTAMP", 0 }
            };

            int selectedFrMode = cmbFrWg.Text != "" ? modes[cmbFrWg.Text] : 1;
            var command = new
            {
                cmd = "START_FR",
                billno = DateTime.Now.ToString("yyyyMMddHHmmssfff"),
                target = 33,
                source = 1,
                msg = "Start FR",
                data = new
                {
                    mode = selectedFrMode,
                    door_id = cmbFrId.SelectedIndex + 1,
                    timestamp = DateTime.Now.ToString("yyyyMMddHHmmss")
                }
            };

            SendTcpData(JsonConvert.SerializeObject(command));
        }

        private void btnSetDirect_Click(object sender, EventArgs e)
        {
            var command = new
            {
                cmd = "SET_PASS_DIRECT",
                billno = DateTime.Now.ToString("yyyyMMddHHmmssfff"),
                target = 33,
                source = 1,
                msg = "Set Pass Direct",
                data = new
                {
                    direct = cmbDirect.SelectedIndex + 1
                }
            };

            SendTcpData(JsonConvert.SerializeObject(command));
        }

        private void sentClientRegist()
        {
            var command = new
            {
                cmd = "REG_CLIENT",
                billno = DateTime.Now.ToString("yyyyMMddHHmmssfff"),
                target = 33,
                source = 1,
                msg = "Client Regist",
                data = new
                {
                    client_type = 1
                }
            };
            SendTcpData(JsonConvert.SerializeObject(command));
        }
    }
}