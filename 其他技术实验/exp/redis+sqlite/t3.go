package main

import (
	"context"
	"fmt"
	"time"

	"github.com/redis/go-redis/v9"
	_ "modernc.org/sqlite"
)

func checkIn(ctx context.Context, rdb *redis.Client, uid string) {
	dayKey := "checkin:" + time.Now().Format("20060102")
	added, _ := rdb.SAdd(ctx, dayKey, uid).Result()
	if added == 0 {
		fmt.Println("今日已签到")
		return
	} // 今日已签，幂等拦住
	_ = rdb.Expire(ctx, dayKey, 48*time.Hour).Err()
	_ = rdb.ZIncrBy(ctx, "board", 10, uid).Err()
	fmt.Println("签到成功，积分 +10")
}
func solve3() {
	ctx := context.Background()
	rdb := redis.NewClient(&redis.Options{Addr: "127.0.0.1:6379", Protocol: 2, DisableIndentity: true})
	defer rdb.Close()

	if err := rdb.Ping(ctx).Err(); err != nil {
		fmt.Println("连接 Redis 失败:", err)
		return
	}
	for {
		fmt.Println("请输入操作：1.签到 2.查询前三  3.退出")
		var op int
		fmt.Scanln(&op)
		switch op {
		case 1:
			// 签到逻辑
			userID := "user123" // 假设用户ID为user123
			fmt.Println("请输入用户ID：")
			fmt.Scanln(&userID)
			checkIn(ctx, rdb, userID)
		case 2:
			// 查询前三逻辑
			top3, _ := rdb.ZRevRangeWithScores(ctx, "board", 0, 2).Result()
			for _, z := range top3 {
				fmt.Println(z.Member, z.Score)
			}
		case 3:
			return
		default:
			fmt.Println("无效操作")
		}
	}
}
