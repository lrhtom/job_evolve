package main

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"time"

	"github.com/redis/go-redis/v9"
	_ "modernc.org/sqlite"
)

type User struct {
	ID   int64  `json:"id"`
	Name string `json:"name"`
}

func AddUser(ctx context.Context, rdb *redis.Client, db *sql.DB, name string) (int64, error) {
	// 1. 真正插入新人物（利用 UNIQUE 约束防重名）
	res, err := db.ExecContext(ctx, `INSERT INTO users(name) VALUES(?)`, name)
	if err != nil {
		return 0, err
	}
	newID, _ := res.LastInsertId()

	// 2. 删除可能残留的 "__NULL__" 防穿透哨兵缓存
	_ = rdb.Del(ctx, "u:name:"+name).Err()
	return newID, nil
}

func CheckUser(ctx context.Context, rdb *redis.Client, db *sql.DB, name string) (*User, error) {
	key := "u:name:" + name

	// 1. 先查 Redis 缓存
	raw, err := rdb.Get(ctx, key).Result()
	if err == nil {
		if raw == "__NULL__" {
			fmt.Println("-> [命中 Redis 空哨兵] 拦截穿透，未查库")
			return nil, sql.ErrNoRows
		}
		var u User
		if json.Unmarshal([]byte(raw), &u) == nil {
			fmt.Println("-> [命中 Redis 缓存]")
			return &u, nil
		}
	}

	// 2. 未命中则回源查 SQLite
	var u User
	err = db.QueryRowContext(ctx, `SELECT id, name FROM users WHERE name=?`, name).Scan(&u.ID, &u.Name)
	if errors.Is(err, sql.ErrNoRows) {
		fmt.Println("-> [SQLite 查无此人] 写入 30s 空哨兵防穿透")
		_ = rdb.Set(ctx, key, "__NULL__", 30*time.Second).Err()
		return nil, sql.ErrNoRows
	}
	if err != nil {
		return nil, err
	}

	// 3. 回填 Redis 缓存（5 分钟）
	b, _ := json.Marshal(u)
	_ = rdb.Set(ctx, key, b, 5*time.Minute).Err()
	fmt.Println("-> [回源 SQLite 成功] 已写入 Redis 缓存")
	return &u, nil
}

func main() {
	ctx := context.Background()
	rdb := redis.NewClient(&redis.Options{
		Addr:             "127.0.0.1:6379",
		Protocol:         2,
		DisableIndentity: true,
	})
	defer rdb.Close()

	if err := rdb.Ping(ctx).Err(); err != nil {
		fmt.Println("连接 Redis 失败:", err)
		return
	}

	db, err := sql.Open("sqlite", "file:cache_demo.db?_pragma=busy_timeout(5000)&_pragma=journal_mode(WAL)")
	if err != nil {
		fmt.Println("打开 SQLite 失败:", err)
		return
	}
	defer db.Close()
	db.SetMaxOpenConns(1)

	_, err = db.ExecContext(ctx, `
		CREATE TABLE IF NOT EXISTS users (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			name TEXT NOT NULL UNIQUE
		);
		INSERT OR IGNORE INTO users(name) VALUES('alice');
	`)
	if err != nil {
		fmt.Println("建表失败:", err)
		return
	}

	for {
		fmt.Println("\n请输入操作：1.按name查询  2.添加人物  3.退出")
		var op int
		if _, err := fmt.Scanln(&op); err != nil {
			var discard string
			_, _ = fmt.Scanln(&discard)
			continue
		}

		switch op {
		case 1:
			var name string
			fmt.Print("请输入要查询的 name：")
			if _, err := fmt.Scanln(&name); err != nil || name == "" {
				continue
			}
			u, err := CheckUser(ctx, rdb, db, name)
			if errors.Is(err, sql.ErrNoRows) {
				fmt.Println("结果：查无此人")
			} else if err != nil {
				fmt.Println("查询失败:", err)
			} else {
				fmt.Printf("结果：ID=%d, Name=%s\n", u.ID, u.Name)
			}
		case 2:
			var name string
			fmt.Print("请输入要添加的 name：")
			if _, err := fmt.Scanln(&name); err != nil || name == "" {
				continue
			}
			newID, err := AddUser(ctx, rdb, db, name)
			if err != nil {
				fmt.Println("添加失败（可能重名）:", err)
			} else {
				fmt.Printf("添加成功！分配 ID=%d（已清理旧空缓存）\n", newID)
			}
		case 3:
			return
		default:
			fmt.Println("无效操作")
		}
	}
}
