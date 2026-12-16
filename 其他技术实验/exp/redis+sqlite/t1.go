package main

import (
	"context"
	"errors"
	"fmt"
	"math/rand"
	"strconv"
	"time"

	"github.com/redis/go-redis/v9"
)

func solve() {
	ctx := context.Background()
	rdb := redis.NewClient(&redis.Options{
		Addr:             "127.0.0.1:6379",
		Protocol:         2,    // 兼容 Redis 3.0 RESP2
		DisableIndentity: true, // 跳过 CLIENT SETINFO
	})
	defer rdb.Close()

	if err := rdb.Ping(ctx).Err(); err != nil {
		fmt.Println("连接 Redis 失败:", err)
		return
	}

	for {
		var phoneNumber string
		fmt.Print("请输入手机号：")
		if _, err := fmt.Scanln(&phoneNumber); err != nil || phoneNumber == "" {
			continue
		}

		key := "sms:" + phoneNumber // 加业务前缀防撞 key

		// 1. 检查是否已发送且未过期
		_, err := rdb.Get(ctx, key).Result()
		if err == nil {
			ttl := rdb.TTL(ctx, key).Val()
			fmt.Println("已发送过，请勿重发，剩余有效时间:", ttl)
			// 如果你想测试直接输入核销，这里先不 continue 也行；按防重发则跳过发送直接去输入：
		} else if !errors.Is(err, redis.Nil) {
			fmt.Println("查询 Redis 出错:", err)
			continue
		} else {
			// 2. 不存在才生成并写入 60s 验证码
			vNum := strconv.Itoa(rand.Intn(900000) + 100000)
			if err := rdb.Set(ctx, key, vNum, 60*time.Second).Err(); err != nil {
				fmt.Println("发送验证码失败:", err)
				continue
			}
			fmt.Println("发送成功（模拟短信），验证码为:", vNum)
		}

		// 3. 让用户输入后，再去 Redis 现查真值（确保没过期！）
		var inputCode string
		fmt.Print("请输入验证码：")
		_, _ = fmt.Scanln(&inputCode)

		realCode, err := rdb.Get(ctx, key).Result()
		if errors.Is(err, redis.Nil) {
			fmt.Println("验证码已过期或不存在")
			continue
		} else if err != nil {
			fmt.Println("校验失败:", err)
			continue
		}

		if inputCode == realCode {
			_ = rdb.Del(ctx, key).Err() // 核销成功后立即销毁，防止二次使用
			fmt.Println("验证码正确，已核销销毁")
		} else {
			fmt.Println("验证码错误")
		}
	}
}
